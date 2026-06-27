const http = require('http');
const req = http.request('http://localhost:3000/api/invoices', { method: 'POST', headers: { 'Content-Type': 'application/json' } }, res => {
  console.log(res.statusCode);
  res.on('data', d => process.stdout.write(d));
});
req.write(JSON.stringify({ company: 'G-DECO' }));
req.end();
