const initSqlJs = require('./node_modules/sql.js/dist/sql-asm.js');
const fs = require('fs');
const path = require('path');

const dbPath = path.join(process.env.APPDATA, 'sticki-app', 'sticki.db');
console.log('DB path:', dbPath);

if (!fs.existsSync(dbPath)) {
  console.log('DB not found — installer flag will be unset by default on first launch');
  process.exit(0);
}

initSqlJs().then(function(SQL) {
  const buf = fs.readFileSync(dbPath);
  const db = new SQL.Database(buf);
  
  try {
    db.run("DELETE FROM app_settings WHERE key = 'installer_completed'");
    db.run("DELETE FROM app_settings WHERE key = 'installer_cancelled'");
    const data = db.export();
    fs.writeFileSync(dbPath, Buffer.from(data));
    console.log('SUCCESS: Reset installer_completed flag');
  } catch(e) {
    console.log('Note:', e.message);
  }
  db.close();
}).catch(function(e) {
  console.log('Error loading sql.js:', e.message);
});
