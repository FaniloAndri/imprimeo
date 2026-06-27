const Database = require('better-sqlite3');
const db = new Database('./database.sqlite');
try {
  const info = db.prepare(`
    INSERT INTO invoices (
      company, date, deliveryDate, clientName, clientPhone,
      deliveryLocation, items, subtotal, shippingFee, advance, total, remarks
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    'G-DECO', '2026-06-26', '2026-06-27', 'Test', '123',
    'Location', JSON.stringify([]), 0, 0, 0, 0, 'Remarks'
  );
  console.log('Success:', info);
} catch (e) {
  console.error('Error:', e);
}
