// At-least-once email delivery: a crash after SMTP accepts a message can cause a retry.
// Database-backed intent prevents a successful booking from losing its notification.
async function deliverNext(database,mailer,siteUrl) {
  if(!mailer.configured)return {status:'not_configured'};
  const origin=new URL(siteUrl);
  if(!['http:','https:'].includes(origin.protocol))throw new Error('Invalid FRONTEND_URL');
  return database.transaction(async client=>{
    const row=(await client.query(`SELECT o.* FROM bookme.email_outbox o
      WHERE o.status IN ('pending','failed') AND o.attempts<5 AND o.available_at<=now()
      AND NOT EXISTS(SELECT 1 FROM bookme.email_outbox earlier WHERE earlier.booking_id=o.booking_id
        AND earlier.sequence<o.sequence AND earlier.status<>'sent')
      ORDER BY o.sequence FOR UPDATE OF o SKIP LOCKED LIMIT 1`)).rows[0];
    if(!row)return {status:'empty'};
    const booking=row.payload;
    let result;
    try{result=await mailer.send({to:booking.visitor_email,subject:'Booking '+row.event,
      text:`Hello ${booking.visitor_name}, your ${booking.service_name} booking is ${row.event} for ${booking.date} at ${booking.time_slot}. Manage: ${new URL(booking.manage_url,origin).href}`});}
    catch{result={status:'failed'};}
    if(result.status==='not_configured')return result;
    const status=result.status==='sent'?'sent':'failed';
    await client.query("UPDATE bookme.email_outbox SET status=$1,attempts=attempts+1,available_at=now()+make_interval(secs=>least(3600,30*power(2,attempts)::integer)) WHERE id=$2",[status,row.id]);
    return {status,id:row.id};
  });
}
module.exports={deliverNext};
