const fs = require('fs');
const path = require('path');

// Read server.js directly WITHOUT any require
const source = fs.readFileSync(path.join(__dirname, '../server.js'));
console.log('Direct read:', source.length);

// Now try the test scenario
const source2 = fs.readFileSync(path.join(__dirname, '../server.js'));
console.log('Second read:', source2.length);

// Check if they match
console.log('Same file:', source === source2);

// Try the regex on first read
const match = source.match(new RegExp('CREATE TABLE IF NOT EXISTS ' + 'pages' + ' \\([\\s\\S]*?\\n\\);'));
console.log('First read regex:', match ? 'YES' : 'NO');

const match2 = source2.match(new RegExp('CREATE TABLE IF NOT EXISTS ' + 'pages' + ' \\([\\s\\S]*?\\n\\);'));
console.log('Second read regex:', match2 ? 'YES' : 'NO');

// What if we buffer it?
const buf = Buffer.from(source);
const str = buf.toString('utf8');
const match3 = str.match(new RegExp('CREATE TABLE IF NOT EXISTS ' + 'pages' + ' \\([\\s\\S]*?\\n\\);'));
console.log('Buffer round-trip regex:', match3 ? 'YES' : 'NO');

// Check for hidden chars at start
console.log('First 10 chars:', JSON.stringify(source.substring(0, 10)));
