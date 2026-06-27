const Database = require('better-sqlite3');
const db = new Database('database.sqlite');
const invoices = db.prepare('SELECT id, items FROM invoices').all();

for (const inv of invoices) {
  let parsed = inv.items;
  while (typeof parsed === 'string' && (parsed.startsWith('"[') || parsed.startsWith('"\\"'))) {
    try {
      parsed = JSON.parse(parsed);
    } catch(e) {
      break;
    }
  }
  if (parsed !== inv.items) {
     db.prepare('UPDATE invoices SET items = ? WHERE id = ?').run(typeof parsed === 'string' ? parsed : JSON.stringify(parsed), inv.id);
  }
}
console.log('Fixed double stringified items');
