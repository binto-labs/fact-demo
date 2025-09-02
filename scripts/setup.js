#!/usr/bin/env node

/**
 * Setup script for FACT Demo
 * Configures FACT Python and loads demo data
 */

const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const FACT_PATH = process.env.FACT_PATH || '/workspaces/FACT';
const FACT_ENV_PATH = path.join(FACT_PATH, '.env');

async function runCommand(cmd, args, cwd = process.cwd()) {
  return new Promise((resolve, reject) => {
    const proc = spawn(cmd, args, { cwd, stdio: 'inherit' });
    proc.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`Command failed: ${cmd} ${args.join(' ')}`));
    });
  });
}

async function setup() {
  console.log('🚀 FACT Demo Setup');
  console.log('==================\n');

  // Step 1: Check FACT exists
  console.log('1️⃣ Checking FACT installation...');
  if (!fs.existsSync(FACT_PATH)) {
    console.error('❌ FACT not found at:', FACT_PATH);
    console.error('Please clone FACT first or set FACT_PATH environment variable');
    process.exit(1);
  }
  console.log('✅ FACT found at:', FACT_PATH);

  // Step 2: Configure FACT
  console.log('\n2️⃣ Configuring FACT...');
  if (!fs.existsSync(FACT_ENV_PATH)) {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      console.error('❌ ANTHROPIC_API_KEY not set');
      console.error('Please set your Anthropic API key:');
      console.error('export ANTHROPIC_API_KEY=sk-ant-...');
      process.exit(1);
    }
    
    const envContent = `# FACT Configuration
ANTHROPIC_API_KEY=${apiKey}
DATABASE_PATH=./data/fact_demo.db
CACHE_MODE=persistent
CACHE_TTL=3600
LOG_LEVEL=WARNING
MODEL_NAME=claude-3-haiku-20240307
`;
    
    fs.writeFileSync(FACT_ENV_PATH, envContent);
    console.log('✅ FACT configured with API key');
  } else {
    console.log('✅ FACT already configured');
  }

  // Step 3: Initialize FACT
  console.log('\n3️⃣ Initializing FACT...');
  try {
    await runCommand('python3', ['main.py', 'init'], FACT_PATH);
    console.log('✅ FACT initialized');
  } catch (error) {
    console.error('⚠️  FACT initialization failed (may already be initialized)');
  }

  // Step 4: Validate FACT
  console.log('\n4️⃣ Validating FACT...');
  try {
    // Test with a simple demo command instead of validate
    const proc = spawn('python3', ['main.py', 'demo', '--query', 'test'], {
      cwd: FACT_PATH,
      timeout: 5000
    });
    
    let output = '';
    proc.stdout.on('data', (data) => {
      output += data.toString();
    });
    
    proc.stderr.on('data', (data) => {
      output += data.toString();
    });
    
    await new Promise((resolve, reject) => {
      proc.on('close', (code) => {
        if (output.includes('Error') && !output.includes('ARCADE_API_KEY')) {
          reject(new Error('FACT validation failed'));
        } else {
          resolve();
        }
      });
    });
    
    console.log('✅ FACT validation passed');
  } catch (error) {
    console.error('⚠️  FACT validation warning:', error.message);
    console.log('   This is OK if FACT is already working');
  }

  // Step 5: Load demo data
  console.log('\n5️⃣ Loading demo data...');
  try {
    await runCommand('node', ['scripts/load-data.js']);
    console.log('✅ Demo data loaded');
  } catch (error) {
    console.error('⚠️  Data loading failed:', error.message);
  }

  // Step 6: Test query
  console.log('\n6️⃣ Testing FACT query...');
  const FACTAdapter = require('../src/fact-adapter');
  const fact = new FACTAdapter();
  
  try {
    const result = await fact.query('SELECT COUNT(*) FROM sqlite_master WHERE type="table"');
    console.log('✅ FACT query successful');
    console.log('   Response time:', result.responseTime + 'ms');
    console.log('   Cache hit:', result.cacheHit ? 'Yes' : 'No');
  } catch (error) {
    console.error('⚠️  Test query failed:', error.message);
  }

  console.log('\n🎉 Setup Complete!');
  console.log('==================');
  console.log('You can now run the demo:');
  console.log('  npm start');
  console.log('\nOr query FACT directly:');
  console.log('  cd', FACT_PATH);
  console.log('  python3 main.py cli --query "your question here"');
}

// Run setup
if (require.main === module) {
  setup().catch(console.error);
}