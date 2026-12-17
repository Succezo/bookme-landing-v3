const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '../server.js'), 'utf8');
console.log('length:', source.length);

const testCases = [
  { regex: 'CREATE TABLE IF NOT EXISTS ' + 'pages' + ' \\([\\s\\S]*?\\n\\);', name: 'literal escape' },
  { regex: 'CREATE TABLE IF NOT EXISTS pages ([\\s\\S]*?\\n);', name: 'no escape' },
  { regex: 'CREATE TABLE IF NOT EXISTS pages (.|\\n)*?\\n\);', name: 'dot+newline' },
];

for (const tc of testCases) {
  const re = new RegExp(tc.regex);
  const match = source.match(re);
  console.log(tc.name + ':', match ? 'PASS' : 'FAIL');
}

// Also try: what if we construct regex without RegExp constructor?
const pagesLiteral = 'CREATE TABLE IF NOT EXISTS pages ([\\s\\S]*?\\n);';
console.log('\nLiteral regex match:', /CREATE TABLE IF NOT EXISTS pages ([\s\S]*?\n);/.test(source));
