// Print what the regex actually matches
const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '../server.js'), 'utf8');

// Use the exact same regex string as the test (in heredoc, literal characters)
const testRegex = new RegExp('CREATE TABLE IF NOT EXISTS ' + 'pages' + ' \\([\\s\\S]*?\\n\\);');
console.log('testRegex source:', testRegex);
console.log('pages match:', testRegex.test(source));

// Also: what if there's a buffer/encoding issue?
const buf = fs.readFileSync(path.join(__dirname, '../server.js'));
const bufStr = buf.toString('utf8');
const bufRegex = new RegExp('CREATE TABLE IF NOT EXISTS ' + 'pages' + ' \\([\\s\\S]*?\\n\\);');
console.log('buf pages match:', bufRegex.test(bufStr));

// Try with actual newline instead of \n
const nlRegex = new RegExp('CREATE TABLE IF NOT EXISTS pages \(.*?\);', 's');
console.log('single-line match:', nlRegex.test(source));
