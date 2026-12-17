const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const parser = require('./frontend/node_modules/@babel/parser');
let checked = 0;
let failures = 0;
function check(directory, frontend) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (['node_modules', 'dist', 'data', '.test-data', 'backups'].includes(entry.name)) continue;
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) check(file, frontend);
    else if (/\.(js|jsx|cjs)$/.test(file)) {
      try {
        const source = fs.readFileSync(file, 'utf8');
        if (frontend) parser.parse(source, { sourceType: 'unambiguous', plugins: ['jsx'] });
        else new vm.Script(source, { filename: file });
        checked++;
      } catch (error) { failures++; console.error(file + ': ' + error.message); }
    }
  }
}
check(path.join(__dirname, 'frontend', 'src'), true);
check(path.join(__dirname, 'backend'), false);
console.log(`${checked} source files parsed; ${failures} failures`);
process.exitCode = failures ? 1 : 0;
