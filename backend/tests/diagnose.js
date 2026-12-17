const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');
const init = require('../patches/public-endpoints');

const source = fs.readFileSync(path.join(__dirname, '../server.js'), 'utf8');
console.log('Before init: source length =', source.length);
console.log('Char at idx 6650 (mid-pages-def):', JSON.stringify(source.substring(6650, 6680)));

const init2 = require('../patches/public-endpoints');
const source2 = fs.readFileSync(path.join(__dirname, '../server.js'), 'utf8');
console.log('After 2nd require: source length =', source2.length);
console.log('Char at idx 6650:', JSON.stringify(source2.substring(6650, 6680)));

// Test direct read after require
const stat1 = fs.statSync(path.join(__dirname, '../server.js'));
console.log('File size now:', stat1.size);
