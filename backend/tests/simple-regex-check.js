const fs = require('fs');
const path = require('path');

const source = fs.readFileSync(path.join(__dirname, '../server.js'), 'utf8');
console.log('File path:', path.join(__dirname, '../server.js'));
console.log('Exists:', fs.existsSync(path.join(__dirname, '../server.js')));
console.log('File size:', source.length);

// Check if file ends with a newline (important for \n\; regex)
console.log('Last 5 chars:', JSON.stringify(source.slice(-5)));
console.log('Ends with newline+semicolon:', source.trimEnd().endsWith(';'));

// Check for pages table
const idx = source.indexOf('CREATE TABLE IF NOT EXISTS pages');
console.log('pages CREATE TABLE at index:', idx);
console.log('Context (first 300 chars after idx):', JSON.stringify(source.substring(idx, idx + 300)));

// Try the regex from the test
for (const table of ['pages']) {
  const match = source.match(new RegExp('CREATE TABLE IF NOT EXISTS ' + table + ' \\([\\s\\S]*?\\n\\);'));
  console.log('regex match:', match ? 'YES' : 'NO');
}
