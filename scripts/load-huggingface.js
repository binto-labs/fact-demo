#!/usr/bin/env node

/**
 * Load Hugging Face datasets into FACT's database
 * Downloads and imports real-world datasets for compelling demos
 */

const https = require('https');
const fs = require('fs');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();
const { parse } = require('csv-parse');

const FACT_DB_PATH = process.env.FACT_DATABASE || '/workspaces/FACT/data/fact_demo.db';
const DATASETS_DIR = path.join(__dirname, '..', 'datasets');

// Hugging Face dataset configurations
const HF_DATASETS = {
  spotify: {
    url: 'https://huggingface.co/datasets/maharshipandya/spotify-tracks-dataset/resolve/main/dataset.csv',
    name: 'spotify_tracks',
    description: 'Spotify tracks with audio features and popularity metrics'
  },
  sales: {
    url: 'https://raw.githubusercontent.com/plotly/datasets/master/sales_data_sample.csv',
    name: 'sales_data',
    description: 'Sales transactions with customer and product details'
  },
  ecommerce: {
    url: 'https://raw.githubusercontent.com/databricks/Spark-The-Definitive-Guide/master/data/retail-data/all/online-retail-dataset.csv',
    name: 'ecommerce_transactions',
    description: 'E-commerce transactions with customer behavior'
  }
};

async function downloadDataset(dataset) {
  const filePath = path.join(DATASETS_DIR, `${dataset.name}.csv`);
  
  // Skip if already downloaded
  if (fs.existsSync(filePath)) {
    console.log(`✓ ${dataset.name} already downloaded`);
    return filePath;
  }
  
  console.log(`📥 Downloading ${dataset.name}...`);
  
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(filePath);
    
    https.get(dataset.url, (response) => {
      if (response.statusCode === 302 || response.statusCode === 301) {
        // Follow redirect
        https.get(response.headers.location, (redirectResponse) => {
          redirectResponse.pipe(file);
          file.on('finish', () => {
            file.close();
            console.log(`✅ Downloaded ${dataset.name}`);
            resolve(filePath);
          });
        });
      } else {
        response.pipe(file);
        file.on('finish', () => {
          file.close();
          console.log(`✅ Downloaded ${dataset.name}`);
          resolve(filePath);
        });
      }
    }).on('error', (err) => {
      fs.unlink(filePath, () => {});
      reject(err);
    });
  });
}

async function importToFACT(filePath, tableName) {
  return new Promise((resolve, reject) => {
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
    
    // Parse headers
    const headers = lines[0].split(',').map(h => 
      h.trim()
        .replace(/[^a-zA-Z0-9_]/g, '_')
        .replace(/^[0-9]/, '_$&')
        .toLowerCase()
    );
    
    // Drop existing table if it exists
    db.run(`DROP TABLE IF EXISTS ${tableName}`, (err) => {
      if (err) console.error('Drop table error:', err);
      
      // Create table with proper types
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
        const parser = parse({
          columns: true,
          skip_empty_lines: true,
          relax_column_count: true,
          trim: true
        });
        
        const stream = fs.createReadStream(filePath);
        
        stream.pipe(parser)
          .on('data', (row) => {
            const values = headers.map(h => {
              // Map original header to cleaned header
              const originalHeader = Object.keys(row).find(key => 
                key.trim().replace(/[^a-zA-Z0-9_]/g, '_').replace(/^[0-9]/, '_$&').toLowerCase() === h
              );
              return row[originalHeader] || null;
            });
            
            const placeholders = headers.map(() => '?').join(', ');
            const insert = `INSERT INTO ${tableName} VALUES (${placeholders})`;
            
            db.run(insert, values, (err) => {
              if (err) {
                console.error('Insert error:', err);
              } else {
                count++;
              }
            });
          })
          .on('end', () => {
            db.close();
            console.log(`✅ Imported ${count} rows into ${tableName}`);
            resolve(count);
          })
          .on('error', (err) => {
            console.error('Parse error:', err);
            reject(err);
          });
      });
    });
  });
}

async function main() {
  console.log('🚀 FACT Hugging Face Data Loader');
  console.log('==================================\n');
  
  // Ensure datasets directory exists
  if (!fs.existsSync(DATASETS_DIR)) {
    fs.mkdirSync(DATASETS_DIR, { recursive: true });
  }
  
  // Ensure database exists
  if (!fs.existsSync(FACT_DB_PATH)) {
    const dbDir = path.dirname(FACT_DB_PATH);
    if (!fs.existsSync(dbDir)) {
      fs.mkdirSync(dbDir, { recursive: true });
    }
    fs.closeSync(fs.openSync(FACT_DB_PATH, 'w'));
    console.log('✅ Created FACT database');
  }
  
  // Download and import datasets
  let totalRows = 0;
  
  for (const [key, dataset] of Object.entries(HF_DATASETS)) {
    try {
      console.log(`\nProcessing ${dataset.description}...`);
      const filePath = await downloadDataset(dataset);
      const rows = await importToFACT(filePath, dataset.name);
      totalRows += rows;
    } catch (error) {
      console.error(`❌ Failed to process ${dataset.name}:`, error.message);
    }
  }
  
  // Also import existing CSV files
  console.log('\n📂 Importing existing CSV files...');
  const existingFiles = fs.readdirSync(DATASETS_DIR)
    .filter(f => f.endsWith('.csv') && !Object.values(HF_DATASETS).some(d => f === `${d.name}.csv`));
  
  for (const file of existingFiles) {
    const tableName = path.basename(file, '.csv').toLowerCase().replace(/[^a-z0-9]/g, '_');
    try {
      const rows = await importToFACT(path.join(DATASETS_DIR, file), tableName);
      totalRows += rows;
    } catch (error) {
      console.error(`❌ Failed to import ${file}:`, error.message);
    }
  }
  
  console.log('\n' + '='.repeat(50));
  console.log(`🎉 Data loading complete!`);
  console.log(`📊 Total rows imported: ${totalRows.toLocaleString()}`);
  console.log(`💾 Database: ${FACT_DB_PATH}`);
  console.log('\nYou can now query this data through FACT:');
  console.log('  - Spotify music analytics');
  console.log('  - Sales performance data');
  console.log('  - E-commerce transactions');
  console.log('  - Customer behavior patterns');
}

// Run if called directly
if (require.main === module) {
  main().catch(console.error);
}

module.exports = { downloadDataset, importToFACT };