#!/usr/bin/env node

/**
 * Load demo data into FACT's database
 * Simple script that populates SQLite with sample datasets
 */

const sqlite3 = require('sqlite3').verbose();
const fs = require('fs');
const path = require('path');
const { parse } = require('csv-parse');

const FACT_DB_PATH = process.env.FACT_DATABASE || '/workspaces/FACT/data/fact_demo.db';
const DATASETS_DIR = path.join(__dirname, '..', 'datasets');

async function loadCSV(filePath, tableName) {
  return new Promise((resolve, reject) => {
    const db = new sqlite3.Database(FACT_DB_PATH);
    
    console.log(`📂 Loading ${filePath} into table ${tableName}...`);
    
    // Read first line to get headers
    const fileContent = fs.readFileSync(filePath, 'utf8');
    const lines = fileContent.split('\n');
    const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
    
    // Create table with all columns as TEXT for simplicity
    const columns = headers.map(h => `"${h}" TEXT`).join(', ');
    const createTable = `CREATE TABLE IF NOT EXISTS ${tableName} (${columns})`;
    
    db.run(createTable, (err) => {
      if (err) {
        console.error('Error creating table:', err);
        reject(err);
        return;
      }
      
      // Parse and insert data
      const parser = parse({
        columns: true,
        skip_empty_lines: true
      });
      
      let count = 0;
      const stream = fs.createReadStream(filePath);
      
      stream.pipe(parser)
        .on('data', (row) => {
          const values = headers.map(h => row[h] || null);
          const placeholders = headers.map(() => '?').join(', ');
          const insert = `INSERT INTO ${tableName} VALUES (${placeholders})`;
          
          db.run(insert, values, (err) => {
            if (err) console.error('Insert error:', err);
            else count++;
          });
        })
        .on('end', () => {
          db.close();
          console.log(`✅ Loaded ${count} rows into ${tableName}`);
          resolve(count);
        })
        .on('error', reject);
    });
  });
}

async function main() {
  console.log('🚀 FACT Data Loader');
  console.log('==================');
  console.log(`Database: ${FACT_DB_PATH}`);
  console.log(`Datasets: ${DATASETS_DIR}\n`);

  // Check if database exists
  if (!fs.existsSync(FACT_DB_PATH)) {
    console.log('⚠️  Creating new database...');
    // Touch the file to create it
    fs.closeSync(fs.openSync(FACT_DB_PATH, 'w'));
  }

  // Load all CSV files in datasets directory
  const files = fs.readdirSync(DATASETS_DIR).filter(f => f.endsWith('.csv'));
  
  if (files.length === 0) {
    console.log('⚠️  No CSV files found in datasets directory');
    console.log('📥 Downloading sample dataset...');
    
    // Download a sample dataset if none exist
    const https = require('https');
    const sampleUrl = 'https://raw.githubusercontent.com/datasciencedojo/datasets/master/titanic.csv';
    const sampleFile = path.join(DATASETS_DIR, 'titanic.csv');
    
    const file = fs.createWriteStream(sampleFile);
    https.get(sampleUrl, (response) => {
      response.pipe(file);
      file.on('finish', async () => {
        file.close();
        console.log('✅ Sample dataset downloaded');
        await loadCSV(sampleFile, 'titanic');
        console.log('\n🎉 Data loading complete!');
        console.log('You can now query this data through FACT');
      });
    });
  } else {
    // Load existing CSV files
    for (const file of files) {
      const tableName = path.basename(file, '.csv').toLowerCase().replace(/[^a-z0-9]/g, '_');
      await loadCSV(path.join(DATASETS_DIR, file), tableName);
    }
    
    console.log('\n🎉 All data loaded successfully!');
    console.log('You can now query this data through FACT');
  }
}

// Run if called directly
if (require.main === module) {
  main().catch(console.error);
}

module.exports = { loadCSV };