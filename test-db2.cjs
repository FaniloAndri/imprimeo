const Database = require('better-sqlite3');
const db = new Database('database.sqlite');
const invoices = db.prepare('SELECT id, items FROM invoices LIMIT 5').all();
console.log(invoices.map(i => typeof i.items + ' ' + i.items));
