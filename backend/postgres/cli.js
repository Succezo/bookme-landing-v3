require('dotenv').config();
const { createDatabase, migrate } = require('./database');
const { createPublicApp } = require('./app');
const { createMailer } = require('../services/transactional-email');
const { deliverNext } = require('./email-outbox');

async function main() {
  const command=process.argv[2];
  if(!['migrate','serve'].includes(command))throw new Error('Usage: node postgres/cli.js migrate|serve');
  const database=createDatabase(process.env.DATABASE_URL);
  if(command==='migrate') {
    try {await migrate(database);console.log('PostgreSQL migrations applied');}
    finally {await database.close();}
    return;
  }
  try {await database.query('SELECT 1 FROM bookme.bookings LIMIT 0');}
  catch(error){await database.close();throw new Error('PostgreSQL schema is unavailable; run the explicit migrate command first');}
  const app=createPublicApp(database);
  const server=app.listen(Number(process.env.PORT||3103),'127.0.0.1',()=>console.log('PostgreSQL public booking API listening on '+server.address().port));
  const mailer=createMailer();let running=false;let stopping=false;
  const timer=setInterval(async()=>{
    if(running||stopping||!mailer.configured)return;
    running=true;
    try{await deliverNext(database,mailer,process.env.FRONTEND_URL);}
    catch{console.error('Email delivery worker failed; pending delivery retained');}
    finally{running=false;}
  },5000);timer.unref();
  async function stop(){
    if(stopping)return;stopping=true;clearInterval(timer);
    server.close(async()=>{await database.close();});
    setTimeout(()=>{console.error('Graceful shutdown timed out');process.exit(1);},20000).unref();
  }
  process.once('SIGINT',stop);process.once('SIGTERM',stop);
  server.on('error',async()=>{clearInterval(timer);await database.close();console.error('PostgreSQL API could not listen');process.exitCode=1;});
}
main().catch(error=>{console.error(error.message.includes('DATABASE_URL')?error.message:'PostgreSQL command failed; check configuration and database readiness');process.exitCode=1;});
