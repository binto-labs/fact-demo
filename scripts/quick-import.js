#!/usr/bin/env node

/**
 * Quick import for the Hugging Face Superstore dataset
 * Optimized for the 9,994 row dataset
 */

const sqlite3 = require('sqlite3').verbose();
const fs = require('fs');
const path = require('path');

const FACT_DB_PATH = process.env.FACT_DATABASE || '/workspaces/FACT/data/fact_demo.db';
const CSV_PATH = path.join(__dirname, '..', 'datasets', 'sales.csv');

async function quickImport() {
  console.log('⚡ Quick Import for Superstore Dataset');
  console.log('=====================================\n');
  
  // Ensure database directory exists
  const dbDir = path.dirname(FACT_DB_PATH);
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }
  
  const db = new sqlite3.Database(FACT_DB_PATH);
  
  console.log('📂 Reading CSV file...');
  const content = fs.readFileSync(CSV_PATH, 'utf8');
  const lines = content.split('\n').filter(line => line.trim());
  
  console.log(`📊 Found ${lines.length} lines`);
  
  // Parse headers
  const headers = lines[0].split(',').map(h => 
    h.trim()
      .replace(/[^a-zA-Z0-9_]/g, '_')
      .replace(/^[0-9]/, '_')
      .toLowerCase()
  );
  
  console.log('📋 Creating sales table...');
  
  // Drop and recreate table
  db.serialize(() => {
    db.run('DROP TABLE IF EXISTS sales');
    
    // Create table with typed columns for better performance
    const createSQL = `
      CREATE TABLE sales (
        row_id INTEGER,
        order_id TEXT,
        order_date TEXT,
        ship_date TEXT,
        ship_mode TEXT,
        customer_id TEXT,
        customer_name TEXT,
        segment TEXT,
        country TEXT,
        city TEXT,
        state TEXT,
        postal_code TEXT,
        region TEXT,
        product_id TEXT,
        category TEXT,
        sub_category TEXT,
        product_name TEXT,
        sales REAL,
        quantity INTEGER,
        discount REAL,
        profit REAL
      )
    `;
    
    db.run(createSQL, (err) => {
      if (err) {
        console.error('❌ Error creating table:', err);
        return;
      }
      
      console.log('✅ Table created');
      console.log('📝 Importing data...');
      
      // Prepare insert statement
      const insertSQL = `INSERT INTO sales VALUES (${headers.map(() => '?').join(',')})`;
      const stmt = db.prepare(insertSQL);
      
      let count = 0;
      const startTime = Date.now();
      
      // Begin transaction for speed
      db.run('BEGIN TRANSACTION');
      
      // Import data (skip header)
      for (let i = 1; i < Math.min(lines.length, 10000); i++) {
        const line = lines[i].trim();
        if (!line) continue;
        
        // Simple CSV parsing (works for this dataset)
        const values = line.split(',').map(v => {
          v = v.trim();
          // Remove quotes if present
          if (v.startsWith('"') && v.endsWith('"')) {
            v = v.slice(1, -1);
          }
          // Convert numbers
          if (!isNaN(v) && v !== '') {
            return parseFloat(v);
          }
          return v;
        });
        
        if (values.length === headers.length) {
          stmt.run(values);
          count++;
          
          if (count % 1000 === 0) {
            console.log(`   Imported ${count} rows...`);
          }
        }
      }
      
      // Commit transaction
      db.run('COMMIT');
      stmt.finalize();
      
      const elapsed = ((Date.now() - startTime) / 1000).toFixed(2);
      console.log(`\n✅ Successfully imported ${count} rows in ${elapsed} seconds`);
      
      // Create indexes for common queries
      console.log('🔧 Creating indexes...');
      db.run('CREATE INDEX idx_sales_date ON sales(order_date)');
      db.run('CREATE INDEX idx_sales_category ON sales(category)');
      db.run('CREATE INDEX idx_sales_region ON sales(region)');
      db.run('CREATE INDEX idx_sales_customer ON sales(customer_id)');
      
      // Show sample queries
      console.log('\n📊 Sample data:');
      db.get('SELECT COUNT(*) as count FROM sales', (err, row) => {
        if (!err) console.log(`   Total rows: ${row.count}`);
      });
      
      db.get('SELECT MIN(order_date) as min_date, MAX(order_date) as max_date FROM sales', (err, row) => {
        if (!err) console.log(`   Date range: ${row.min_date} to ${row.max_date}`);
      });
      
      db.get('SELECT COUNT(DISTINCT customer_id) as customers FROM sales', (err, row) => {
        if (!err) console.log(`   Unique customers: ${row.customers}`);
      });
      
      db.get('SELECT SUM(sales) as total_sales, SUM(profit) as total_profit FROM sales', (err, row) => {
        if (!err) {
          console.log(`   Total sales: $${Math.round(row.total_sales).toLocaleString()}`);
          console.log(`   Total profit: $${Math.round(row.total_profit).toLocaleString()}`);
        }
      });
      
      setTimeout(() => {
        db.close();
        console.log('\n🎉 Import complete! The superstore dataset is ready for FACT demos.');
        console.log('\n💡 Try these queries with FACT:');
        console.log('   "What were our total sales in 2017?"');
        console.log('   "Which product category is most profitable?"');
        console.log('   "Show me the top 10 customers by revenue"');
        console.log('   "What\'s the average order value by region?"');
        console.log('\n🚀 Run: npm start');
      }, 1000);
    });
  });
}

quickImport().catch(console.error);