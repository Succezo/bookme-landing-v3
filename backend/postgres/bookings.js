const { randomUUID, randomBytes, createHash } = require('node:crypto');
function fail(status, message) { throw Object.assign(new Error(message), { status }); }
function validateSlot(date, time) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date)) || new Date(date).toISOString().slice(0,10) !== date) fail(400,'A valid date is required');
  if (typeof time !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) fail(400,'A valid time is required');
}
function createBookingRepository(database) {
  const projection = `SELECT b.id,b.page_id,b.service_id,b.visitor_name,b.visitor_email,b.visitor_phone,b.status,b.notes,
    b.manage_token,s.name AS service_name,p.title,
    to_char(b.starts_at AT TIME ZONE p.timezone,'YYYY-MM-DD') AS date,
    to_char(b.starts_at AT TIME ZONE p.timezone,'HH24:MI') AS time_slot,
    extract(epoch FROM b.ends_at-b.starts_at)::integer/60 AS duration_min
    FROM bookme.bookings b JOIN bookme.pages p ON p.id=b.page_id JOIN bookme.services s ON s.id=b.service_id`;
  async function result(client,id) {
    const booking=(await client.query(projection+' WHERE b.id=$1',[id])).rows[0];
    return {...booking,manage_url:'/manage/'+booking.manage_token};
  }
  async function slot(client,page,service,date,time,excludeId=null) {
    const found = await client.query(`SELECT
      ($1::date+$2::time) AT TIME ZONE $3 AS starts_at,
      (($1::date+$2::time) AT TIME ZONE $3)+make_interval(mins=>$4) AS ends_at
      WHERE ($1::date+$2::time) AT TIME ZONE $3 > now()
      AND EXISTS(SELECT 1 FROM bookme.availability WHERE page_id=$5 AND day_of_week=extract(dow FROM $1::date)
        AND $2::time>=start_time AND ($1::date+$2::time)+make_interval(mins=>$4)<=($1::date+end_time)
        AND extract(epoch FROM ($2::time-start_time))::integer % ($4*60)=0)
      AND NOT EXISTS(SELECT 1 FROM bookme.blackouts WHERE page_id=$5 AND date=$1::date)
      AND NOT EXISTS(SELECT 1 FROM bookme.bookings WHERE page_id=$5 AND status='confirmed'
        AND ($6::text IS NULL OR id<>$6) AND tstzrange(starts_at,ends_at,'[)') &&
        tstzrange(($1::date+$2::time) AT TIME ZONE $3,(($1::date+$2::time) AT TIME ZONE $3)+make_interval(mins=>$4),'[)'))`,
      [date,time,page.timezone,service.duration_min,page.id,excludeId]);
    if (!found.rows.length) fail(409,'This time slot is no longer available');
    return found.rows[0];
  }
  async function outbox(client,booking,event) {
    await client.query('INSERT INTO bookme.email_outbox(id,booking_id,event,payload) VALUES($1,$2,$3,$4)',[randomUUID(),booking.id,event,JSON.stringify(booking)]);
  }
  async function pageAndService(client,pageId,serviceId) {
    const page=(await client.query('SELECT * FROM bookme.pages WHERE (id=$1 OR slug=$1) AND is_published=true FOR UPDATE',[pageId])).rows[0];
    if (!page) fail(404,'Booking page not found');
    const service=(await client.query('SELECT * FROM bookme.services WHERE id=$1 AND page_id=$2 AND active=true',[serviceId,page.id])).rows[0];
    if (!service) fail(404,'Service not found');
    return {page,service};
  }
  return {
    async publicPage(id) {
      const page=(await database.query('SELECT id,slug,title,timezone FROM bookme.pages WHERE (id=$1 OR slug=$1) AND is_published=true',[id])).rows[0];
      if(!page) fail(404,'Booking page not found');
      const services=(await database.query('SELECT id,page_id,name,duration_min FROM bookme.services WHERE page_id=$1 AND active=true ORDER BY name',[page.id])).rows;
      return {page,services,staff:[]};
    },
    async available(id,serviceId,date) {
      validateSlot(date,'00:00');
      const {page,services}=await this.publicPage(id);
      const service=services.find(service=>service.id===serviceId);
      if(!service) fail(404,'Service not found');
      const rows=await database.query(`SELECT DISTINCT to_char(candidate,'HH24:MI') AS time FROM bookme.availability a
        CROSS JOIN LATERAL generate_series($1::date+a.start_time,$1::date+a.end_time-make_interval(mins=>$2),make_interval(mins=>$2)) AS candidate
        WHERE a.page_id=$3 AND a.day_of_week=extract(dow FROM $1::date)
        AND candidate AT TIME ZONE $4 > now()
        AND NOT EXISTS(SELECT 1 FROM bookme.blackouts WHERE page_id=$3 AND date=$1::date)
        AND NOT EXISTS(SELECT 1 FROM bookme.bookings WHERE page_id=$3 AND status='confirmed'
          AND tstzrange(starts_at,ends_at,'[)') && tstzrange(candidate AT TIME ZONE $4,(candidate AT TIME ZONE $4)+make_interval(mins=>$2),'[)'))
        ORDER BY time`,[date,service.duration_min,page.id,page.timezone]);
      const slots=rows.rows.map(row=>row.time);return {slots,available:slots.map(time=>({time,available:true})),date,services};
    },
    async create(pageId,input,key=null) {
      if(!input||typeof input!=='object'||Array.isArray(input)) fail(400,'Booking details are required');
      const {service_id,date,time_slot,visitor_name,visitor_email,visitor_phone='',notes=''}=input;
      validateSlot(date,time_slot);
      if (typeof visitor_name!=='string'||!visitor_name.trim()||visitor_name.length>200||typeof visitor_email!=='string'||visitor_email.length>254||!/^\S+@\S+\.\S+$/.test(visitor_email)) fail(400,'A name and valid email are required');
      if (typeof visitor_phone!=='string'||visitor_phone.length>50||typeof notes!=='string'||notes.length>5000) fail(400,'Invalid booking details');
      if (key!==null && (typeof key!=='string'||!key.length||key.length>100)) fail(400,'Invalid idempotency key');
      if (input.staff_id) fail(400,'Staff selection is unavailable');
      const email=visitor_email.trim().toLowerCase();
      const hash=createHash('sha256').update(JSON.stringify([service_id,date,time_slot,visitor_name.trim(),email,visitor_phone,notes])).digest('hex');
      try {
        return await database.transaction(async client=>{
          const {page,service}=await pageAndService(client,pageId,service_id);
          if(key){
            const previous=(await client.query('SELECT id,request_hash FROM bookme.bookings WHERE page_id=$1 AND idempotency_key=$2',[page.id,key])).rows[0];
            if(previous){if(previous.request_hash!==hash) fail(409,'Idempotency key was already used for another request');return result(client,previous.id);}
          }
          const range=await slot(client,page,service,date,time_slot);
          await client.query('INSERT INTO bookme.contacts(id,owner_id,full_name,email,phone) VALUES($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING',[randomUUID(),page.owner_id,visitor_name.trim(),email,visitor_phone]);
          const contact=(await client.query('SELECT id FROM bookme.contacts WHERE owner_id=$1 AND lower(email)=$2',[page.owner_id,email])).rows[0];
          const id=randomUUID();
          await client.query(`INSERT INTO bookme.bookings(id,page_id,service_id,contact_id,visitor_name,visitor_email,visitor_phone,starts_at,ends_at,manage_token,notes,idempotency_key,request_hash)
            VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,[id,page.id,service.id,contact.id,visitor_name.trim(),email,visitor_phone,range.starts_at,range.ends_at,randomBytes(32).toString('hex'),notes,key,hash]);
          const booking=await result(client,id);await outbox(client,booking,'confirmed');return booking;
        });
      } catch(error){if(error.code==='23P01') fail(409,'This time slot is no longer available');throw error;}
    },
    async get(token){const booking=(await database.query(projection+' WHERE b.manage_token=$1',[token])).rows[0];if(!booking) fail(404,'Booking not found');return {...booking,manage_url:'/manage/'+booking.manage_token};},
    async change(token,changes) {
      if(!changes.cancel) validateSlot(changes.date,changes.time_slot);
      return database.transaction(async client=>{
        const initial=(await client.query('SELECT id,page_id FROM bookme.bookings WHERE manage_token=$1',[token])).rows[0];
        if(!initial) fail(404,'Booking not found');
        const page=(await client.query('SELECT * FROM bookme.pages WHERE id=$1 FOR UPDATE',[initial.page_id])).rows[0];
        const booking=(await client.query('SELECT * FROM bookme.bookings WHERE id=$1 FOR UPDATE',[initial.id])).rows[0];
        if(booking.status==='cancelled'){if(changes.cancel)return result(client,booking.id);fail(409,'Cancelled booking cannot be rescheduled');}
        if(changes.cancel) await client.query("UPDATE bookme.bookings SET status='cancelled' WHERE id=$1",[booking.id]);
        else {
          const service=(await client.query('SELECT * FROM bookme.services WHERE id=$1',[booking.service_id])).rows[0];
          const range=await slot(client,page,service,changes.date,changes.time_slot,booking.id);
          if(range.starts_at.getTime()===booking.starts_at.getTime()&&range.ends_at.getTime()===booking.ends_at.getTime()) return result(client,booking.id);
          await client.query('UPDATE bookme.bookings SET starts_at=$1,ends_at=$2 WHERE id=$3',[range.starts_at,range.ends_at,booking.id]);
        }
        const updated=await result(client,booking.id);await outbox(client,updated,changes.cancel?'cancelled':'rescheduled');return updated;
      });
    },
  };
}
module.exports={createBookingRepository};
