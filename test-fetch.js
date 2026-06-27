fetch('http://localhost:3000/api/factures', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ company: 'test' }) })
  .then(res => { console.log(res.status); return res.text(); })
  .then(console.log)
  .catch(console.error);
