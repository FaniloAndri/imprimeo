const http = require('http');

function doPut(path) {
  const req = http.request({
    hostname: 'localhost',
    port: 3000,
    path: path,
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' }
  }, (res) => {
    let body = '';
    res.on('data', chunk => body += chunk);
    res.on('end', () => console.log('PUT', path, res.statusCode, body));
  });
  req.on('error', console.error);
  req.write('{}');
  req.end();
}

doPut('/api/test/1');
doPut('/api/factures/1');
doPut('/api/factures');
