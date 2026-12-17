const buf = Buffer.from('test pages table');
try {
  const m = buf.match(/pages/);
  console.log('Buffer.match result:', m);
} catch (e) {
  console.log('Buffer.match error:', e.message);
}
