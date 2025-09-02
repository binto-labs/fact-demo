#!/usr/bin/env node

/**
 * Load ideal datasets for FACT demonstration
 * Focuses on business-relevant data that showcases natural language to SQL capabilities
 */

const https = require('https');
const fs = require('fs');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();
const { parse } = require('csv-parse');

const FACT_DB_PATH = process.env.FACT_DATABASE || '/workspaces/FACT/data/fact_demo.db';
const DATASETS_DIR = path.join(__dirname, '..', 'datasets');

// Ideal datasets for demonstrating FACT's capabilities
const IDEAL_DATASETS = {
  // Primary dataset - Comprehensive Superstore from Hugging Face (1K-10K rows!)
  superstore: {
    url: 'https://huggingface.co/datasets/An-j96/SuperstoreData/resolve/main/data.csv',
    name: 'sales',
    description: 'Comprehensive retail superstore data (1K-10K rows) with time series',
    demo_queries: [
      "What were our total sales last quarter?",
      "Which product category is most profitable?",
      "Show me underperforming regions",
      "Which customers haven't ordered in 6 months?",
      "What's our average discount by segment?"
    ]
  },
  
  // E-commerce transactions for online retail demo
  ecommerce: {
    url: 'https://raw.githubusercontent.com/databricks/Spark-The-Definitive-Guide/master/data/retail-data/all/online-retail-dataset.csv',
    name: 'ecommerce',
    description: 'Online retail transactions with customer behavior patterns',
    demo_queries: [
      "What are the top selling products?",
      "Show me customer purchase frequency",
      "Which countries generate most revenue?",
      "What's the average basket size?",
      "Identify seasonal trends"
    ]
  },
  
  // Financial time series for forecasting demos
  store_sales: {
    url: 'https://raw.githubusercontent.com/plotly/datasets/master/sales_data_sample.csv',
    name: 'financial',
    description: 'Sales data with time series for forecasting',
    demo_queries: [
      "Predict next month's sales",
      "Show year-over-year growth",
      "What's the sales trend?",
      "Compare this quarter to last quarter",
      "Which month has highest sales?"
    ]
  },
  
  // Customer data for segmentation
  customers: {
    file: 'customer_data.csv',
    local: true,
    name: 'customers',
    description: 'Customer demographics and behavior',
    demo_queries: [
      "Segment customers by value",
      "Find churned customers",
      "What's customer lifetime value?",
      "Show customer acquisition trends",
      "Which channels bring best customers?"
    ]
  }
};

async function downloadDataset(dataset) {
  if (dataset.local) {
    const filePath = path.join(DATASETS_DIR, dataset.file);
    if (fs.existsSync(filePath)) {
      console.log(`✓ ${dataset.name} found locally`);
      return filePath;
    } else {
      console.log(`⚠️  ${dataset.name} not found at ${filePath}`);
      return null;
    }
  }
  
  const filePath = path.join(DATASETS_DIR, `${dataset.name}.csv`);
  
  // Skip if already downloaded
  if (fs.existsSync(filePath)) {
    console.log(`✓ ${dataset.name} already downloaded`);
    return filePath;
  }
  
  console.log(`📥 Downloading ${dataset.name}...`);
  
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(filePath);
    
    function handleResponse(response, currentUrl) {
      if (response.statusCode === 302 || response.statusCode === 301 || response.statusCode === 307 || response.statusCode === 308) {
        // Follow redirect
        let redirectUrl = response.headers.location;
        
        // Handle relative URLs
        if (redirectUrl.startsWith('/')) {
          const urlParts = new URL(currentUrl);
          redirectUrl = `${urlParts.protocol}//${urlParts.host}${redirectUrl}`;
        }
        
        console.log(`   ↪ Following redirect...`);
        https.get(redirectUrl, (res) => handleResponse(res, redirectUrl)).on('error', reject);
      } else if (response.statusCode === 200) {
        let size = 0;
        response.on('data', (chunk) => {
          size += chunk.length;
        });
        response.pipe(file);
        file.on('finish', () => {
          file.close();
          console.log(`✅ Downloaded ${dataset.name} (${(size / 1024 / 1024).toFixed(2)} MB)`);
          resolve(filePath);
        });
      } else {
        file.close();
        fs.unlink(filePath, () => {});
        reject(new Error(`Failed to download: ${response.statusCode}`));
      }
    }
    
    const request = https.get(dataset.url, (res) => handleResponse(res, dataset.url)).on('error', (err) => {
      file.close();
      fs.unlink(filePath, () => {});
      reject(err);
    });
  });
}

async function importToFACT(filePath, tableName, dataset) {
  return new Promise((resolve, reject) => {
    if (!filePath) {
      resolve(0);
      return;
    }
    
    const db = new sqlite3.Database(FACT_DB_PATH);
    
    console.log(`📊 Importing ${tableName}...`);
    
    // Read first line to get headers
    const fileContent = fs.readFileSync(filePath, 'utf8');
    const lines = fileContent.split('\n').filter(line => line.trim());
    
    if (lines.length === 0) {
      console.error(`⚠️  ${tableName} is empty`);
      resolve(0);
      return;
    }
    
    // Parse headers - clean them for SQL
    const headerLine = lines[0];
    const headers = headerLine.split(',').map(h => 
      h.trim()
        .replace(/["\r]/g, '')
        .replace(/[^a-zA-Z0-9_]/g, '_')
        .replace(/^[0-9]/, '_$&')
        .toLowerCase()
    );
    
    // Drop existing table if it exists
    db.run(`DROP TABLE IF EXISTS ${tableName}`, (err) => {
      if (err) console.error('Drop table error:', err);
      
      // Create table with all TEXT columns for simplicity
      const columns = headers.map(h => `"${h}" TEXT`).join(', ');
      const createTable = `CREATE TABLE ${tableName} (${columns})`;
      
      db.run(createTable, (err) => {
        if (err) {
          console.error('Create table error:', err);
          reject(err);
          return;
        }
        
        // Insert data
        let count = 0;
        const stmt = db.prepare(`INSERT INTO ${tableName} VALUES (${headers.map(() => '?').join(', ')})`);
        
        const parser = parse({
          columns: true,
          skip_empty_lines: true,
          relax_column_count: true,
          trim: true,
          quote: '"',
          escape: '\\'
        });
        
        const stream = fs.createReadStream(filePath);
        
        stream.pipe(parser)
          .on('data', (row) => {
            try {
              const values = headers.map(h => {
                // Find matching column in row (case insensitive)
                const key = Object.keys(row).find(k => 
                  k.toLowerCase().replace(/[^a-z0-9_]/g, '_') === h
                );
                return row[key] || null;
              });
              
              stmt.run(values, (err) => {
                if (!err) count++;
              });
            } catch (e) {
              // Skip problematic rows
            }
          })
          .on('end', () => {
            stmt.finalize();
            
            // Create indexes for common query patterns
            if (tableName === 'sales') {
              db.run(`CREATE INDEX IF NOT EXISTS idx_sales_date ON ${tableName}(order_date)`);
              db.run(`CREATE INDEX IF NOT EXISTS idx_sales_category ON ${tableName}(category)`);
              db.run(`CREATE INDEX IF NOT EXISTS idx_sales_region ON ${tableName}(region)`);
            }
            
            db.close();
            console.log(`✅ Imported ${count} rows into ${tableName}`);
            
            // Show example queries
            if (dataset.demo_queries) {
              console.log(`\n   📝 Example queries for ${tableName}:`);
              dataset.demo_queries.slice(0, 3).forEach(q => 
                console.log(`      • "${q}"`)
              );
            }
            
            resolve(count);
          })
          .on('error', (err) => {
            console.error('Parse error:', err);
            stmt.finalize();
            reject(err);
          });
      });
    });
  });
}

async function showDemoQueries() {
  console.log('\n' + '='.repeat(60));
  console.log('💡 FACT Demo Queries - Try These!');
  console.log('='.repeat(60));
  
  console.log('\n🎯 Natural Language Queries:');
  console.log('   "What were our total sales last quarter?"');
  console.log('   "Which customers are most valuable?"');
  console.log('   "Show me underperforming products"');
  console.log('   "Compare this month to last month"');
  
  console.log('\n📊 Analytics Queries:');
  console.log('   "What\'s the profit margin by category?"');
  console.log('   "Identify seasonal trends"');
  console.log('   "Which regions need attention?"');
  console.log('   "Forecast next quarter\'s revenue"');
  
  console.log('\n🔍 Customer Intelligence:');
  console.log('   "Find customers at risk of churning"');
  console.log('   "What\'s the average order value?"');
  console.log('   "Which products are frequently bought together?"');
  console.log('   "Show customer segmentation"');
}

async function main() {
  console.log('🚀 FACT Ideal Dataset Loader');
  console.log('================================');
  console.log('Loading business-focused datasets for compelling demos\n');
  
  // Ensure directories exist
  if (!fs.existsSync(DATASETS_DIR)) {
    fs.mkdirSync(DATASETS_DIR, { recursive: true });
  }
  
  const dbDir = path.dirname(FACT_DB_PATH);
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }
  
  if (!fs.existsSync(FACT_DB_PATH)) {
    fs.closeSync(fs.openSync(FACT_DB_PATH, 'w'));
    console.log('✅ Created FACT database\n');
  }
  
  // Load datasets
  let totalRows = 0;
  const loadedTables = [];
  
  for (const [key, dataset] of Object.entries(IDEAL_DATASETS)) {
    try {
      console.log(`\n📦 ${dataset.description}`);
      const filePath = await downloadDataset(dataset);
      const rows = await importToFACT(filePath, dataset.name, dataset);
      totalRows += rows;
      if (rows > 0) loadedTables.push(dataset.name);
    } catch (error) {
      console.error(`❌ Failed to process ${dataset.name}:`, error.message);
    }
  }
  
  // Summary
  console.log('\n' + '='.repeat(60));
  console.log('🎉 Data Loading Complete!');
  console.log('='.repeat(60));
  console.log(`📊 Total rows imported: ${totalRows.toLocaleString()}`);
  console.log(`📁 Database: ${FACT_DB_PATH}`);
  console.log(`📋 Tables created: ${loadedTables.join(', ')}`);
  
  // Show demo queries
  await showDemoQueries();
  
  console.log('\n✨ Ready to demo FACT with real business data!');
  console.log('   Run: npm start');
}

// Run if called directly
if (require.main === module) {
  main().catch(console.error);
}

module.exports = { downloadDataset, importToFACT };