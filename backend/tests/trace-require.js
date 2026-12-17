const fs = require('fs');
const path = require('path');

let pageTableIdx = -1;

// Override fs.readFileSync to trace
const orig = fs.readFileSync;
fs.readFileSync = function(filePath, ...args) {
  const result = orig.call(this, filePath, ...args);
  const p = String(filePath);
  if (p.includes('server.js')) {
    console.log('fs.readFileSync called:', p, 'size:', result.length);
    if (pageTableIdx >= 0 && result.length !== pageTableIdx) {
      console.log('  FILE SIZE CHANGED! was:', pageTableIdx, 'now:', result.length);
    }
  }
  return result;
};

console.log('Before require...');
const init = require('./../patches/public-endpoints');
console.log('After require, init type:', typeof init);

// Now try the regex
const source = fs.readFileSync(path.join(__dirname, '../server.js'));
console.log('Source length:', source.length);
const match = source.match(new RegExp('CREATE TABLE IF NOT EXISTS pages \\([\\s\\S]*?\\n\\);'));
console.log('pages regex match:', match ? 'YES' : 'NO');
