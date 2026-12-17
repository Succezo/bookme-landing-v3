const express = require('express');
const helmet = require('helmet');
const { createBookingRepository } = require('./bookings');

function createPublicApp(database) {
  const app=express();
  app.disable('x-powered-by');
  app.use(helmet());
  app.use(express.json({limit:'32kb'}));
  const repository=createBookingRepository(database);
  app.get('/api/health',async(req,res)=>{await database.query('SELECT 1');res.json({status:'ok',database:'postgresql',scope:'public-booking'});});
  app.get('/api/public/:pageId',async(req,res)=>res.json(await repository.publicPage(req.params.pageId)));
  app.get('/api/public/:pageId/slots',async(req,res)=>res.json(await repository.available(req.params.pageId,req.query.serviceId||req.query.service_id,req.query.date)));
  app.post('/api/public/:pageId/book',async(req,res)=>{
    let booking;
    if(req.body?.reschedule_token){
      const existing=await repository.get(req.body.reschedule_token);
      const {page}=await repository.publicPage(req.params.pageId);
      if(existing.page_id!==page.id||existing.service_id!==req.body.service_id) return res.status(400).json({error:'Rescheduling must keep the same page and service'});
      booking=await repository.change(req.body.reschedule_token,{date:req.body.date,time_slot:req.body.time_slot});
    } else booking=await repository.create(req.params.pageId,req.body,req.get('Idempotency-Key')||null);
    res.json({...booking,booking,email_status:'pending'});
  });
  app.get('/api/public/booking/:token',async(req,res)=>res.json({booking:await repository.get(req.params.token)}));
  app.post('/api/public/booking/:token/cancel',async(req,res)=>res.json({booking:await repository.change(req.params.token,{cancel:true}),email_status:'pending'}));
  app.post('/api/public/booking/:token/reschedule',async(req,res)=>res.json({booking:await repository.change(req.params.token,{date:req.body.date,time_slot:req.body.time_slot}),email_status:'pending'}));
  app.use('/api',(req,res)=>res.status(404).json({error:'API endpoint not found'}));
  app.use((error,req,res,next)=>{
    if(res.headersSent)return next(error);
    const status=error.status>=400&&error.status<500?error.status:500;
    res.status(status).json({error:status===500?'Unable to complete request':error.message});
  });
  return app;
}
module.exports={createPublicApp};
