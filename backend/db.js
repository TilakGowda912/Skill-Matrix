const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.resolve(__dirname, 'skills.db');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error connecting to database', err);
  } else {
    console.log('Connected to SQLite database.');
    
    // Create new tables or ensure they exist
    db.run(`
      CREATE TABLE IF NOT EXISTS employee_skills (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT,
        role TEXT,
        skill TEXT,
        proficiency INTEGER,
        batch_id TEXT
      )
    `);

    db.run(`
      CREATE TABLE IF NOT EXISTS role_expectations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        role TEXT,
        skill TEXT,
        expected_level INTEGER,
        UNIQUE(role, skill)
      )
    `);

    // Attempt to add batch_id to existing table if it was created in Phase 1
    db.run("ALTER TABLE employee_skills ADD COLUMN batch_id TEXT", (err) => {
      // It's expected to fail if the column already exists, so we silently ignore
    });
  }
});

module.exports = db;
