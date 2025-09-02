#!/usr/bin/env node

const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('/workspaces/FACT/data/fact_demo.db');

const query = process.argv[2] || "SELECT COUNT(*) FROM sales WHERE state = 'California'";

console.log('\n📊 Direct Database Query Test');
console.log('Query:', query);
console.log('-'.repeat(50));

db.get(query, (err, row) => {
  if (err) {
    console.error('Error:', err.message);
  } else {
    console.log('Result:', JSON.stringify(row, null, 2));
  }
  db.close();
});