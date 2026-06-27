const http = require('http');

const req = http.request({
  hostname: 'localhost',
  port: 3000,
  path: '/api/test/1',
  method: 'PUT',
  headers: { 'Content-Type': 'application/json' }
}, (res) => {
  let body = '';
  res.on('data', chunk => body += chunk);
  res.on('end', () => console.log('PUT', res.statusCode, body));
});
req.on('error', console.error);
req.write('{}');
req.end();
