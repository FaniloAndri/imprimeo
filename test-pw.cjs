const http = require('http');

const data = JSON.stringify({
  username: 'Fanilo',
  oldPassword: 'newpassword',
  newPassword: 'Abc123_++!'
});

const req = http.request({
  hostname: 'localhost',
  port: 3000,
  path: '/api/auth/change-password',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(data)
  }
}, (res) => {});
req.write(data);
req.end();
