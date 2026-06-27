const http = require('http');

const data = JSON.stringify({
  company: "G-DECO",
  date: "26 juin 2026",
  deliveryDate: "2026-06-27",
  clientName: "Test Client",
  clientPhone: "0340000000",
  deliveryLocation: "Location",
  items: [{ id: "1", description: "Test", price: 1000, quantity: 1 }],
  subtotal: 1000,
  shippingFee: 0,
  advance: 0,
  total: 1000,
  remarks: ""
});

const options = {
  hostname: 'localhost',
  port: 3000,
  path: '/api/invoices',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': data.length
  }
};

const req = http.request(options, res => {
  console.log(`statusCode: ${res.statusCode}`);
  let body = '';
  res.on('data', d => {
    body += d;
  });
  res.on('end', () => {
    console.log('Response body:', body);
  });
});

req.on('error', error => {
  console.error(error);
});

req.write(data);
req.end();
