const fs=require('fs'),path=require('path'),Database=require('../backend/node_modules/better-sqlite3');
const db=new Database(path.join(__dirname,'../backend/.test-data/bookme.db'),{readonly:true});
for(const name of ['sales-marketing','public-api','api-integrations','communication-hub','calendar-scheduling','ecommerce-suite','marketing-automation','customer-pipeline','performance-security-suite','advanced-scheduler','analytics-dashboard']){
 const text=fs.readFileSync(path.join(__dirname,'../backend/patches',name+'.js'),'utf8');
 const statements=[...text.matchAll(/CREATE TABLE IF NOT EXISTS\s+(\w+)\s*\(/gi)];
 for(const m of statements){
  const start=m.index;let depth=1,i=start+m[0].length,quote='';
  for(;i<text.length&&depth;i++){const c=text[i];if(quote){if(c===quote){if(text[i+1]===quote)i++;else quote='';}}else if(c==='\''||c==='"')quote=c;else if(c==='(')depth++;else if(c===')')depth--;}
  const scratch=new Database(':memory:');
  try {scratch.exec(text.slice(start,i));const want=scratch.prepare('PRAGMA table_info('+m[1]+')').all();const have=db.prepare('PRAGMA table_info('+m[1]+')').all();if(!have.length)continue;const missing=want.filter(c=>!have.some(h=>h.name===c.name));if(missing.length)console.log(name,m[1],missing.map(c=>c.name).join(','));}catch{}finally{scratch.close();}
 }
}
db.close();
