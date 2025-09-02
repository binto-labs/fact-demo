#!/usr/bin/env node

/**
 * FACT Demo - Showcasing FACT's capabilities
 * This is a thin demonstration layer over FACT, not a reimplementation
 */

const FACTAdapter = require('./fact-adapter');
const readline = require('readline');

const fact = new FACTAdapter();

// Demo queries that showcase FACT's capabilities
const DEMO_QUERIES = {
  cache: [
    "SELECT * FROM sales WHERE quarter = 'Q4'",
    "What were our Q4 sales?",  // Natural language version
    "SELECT * FROM sales WHERE quarter = 'Q4'"  // Repeat to show cache hit
  ],
  nlq: [
    "Which customers haven't ordered in 6 months?",
    "Show me the top 10 products by revenue",
    "What's the average order value this month?"
  ],
  analysis: [
    "Compare this quarter's performance to last quarter",
    "Identify trends in customer behavior",
    "Which products are underperforming?"
  ]
};

async function runDemo(type) {
  console.log(`\n${'='.repeat(60)}`);
  console.log(`Running ${type.toUpperCase()} Demo`);
  console.log('='.repeat(60));
  
  const queries = DEMO_QUERIES[type] || [];
  
  for (const query of queries) {
    console.log(`\nQuery: "${query}"`);
    console.log('-'.repeat(40));
    
    try {
      const result = await fact.query(query);
      
      console.log(`✅ Success!`);
      console.log(`⏱️  Response Time: ${result.responseTime}ms`);
      console.log(`💾 Cache Hit: ${result.cacheHit ? 'YES' : 'NO'}`);
      console.log(`💰 Cost: $${result.cost.toFixed(4)}`);
      
      if (result.result) {
        console.log(`\nResult Preview:`);
        console.log(result.result.substring(0, 200) + '...');
      }
    } catch (error) {
      console.error(`❌ Error: ${error.message}`);
    }
  }
}

async function interactiveMode() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });
  
  console.log(`
╔═══════════════════════════════════════════════════════════════╗
║                     FACT DEMO APPLICATION                     ║
║        Showcasing FACT's Power Without Reimplementing It      ║
╚═══════════════════════════════════════════════════════════════╝

This demo shows how FACT handles:
• Natural language queries
• Multi-tier caching (90% cost reduction)
• Tool execution and data processing
• Sub-100ms response times

Commands:
  cache     - Demo cache performance
  nlq       - Demo natural language queries
  analysis  - Demo analytical queries
  query     - Enter custom query
  help      - Show this help
  exit      - Exit demo

`);
  
  const prompt = () => {
    rl.question('fact-demo> ', async (input) => {
      const cmd = input.trim().toLowerCase();
      
      switch(cmd) {
        case 'cache':
          await runDemo('cache');
          break;
        case 'nlq':
          await runDemo('nlq');
          break;
        case 'analysis':
          await runDemo('analysis');
          break;
        case 'query':
          rl.question('Enter query: ', async (query) => {
            try {
              const result = await fact.query(query);
              console.log(`\nResponse Time: ${result.responseTime}ms`);
              console.log(`Cache Hit: ${result.cacheHit}`);
              console.log(`Cost: $${result.cost.toFixed(4)}`);
              console.log(`Result: ${result.result}`);
            } catch (error) {
              console.error(`Error: ${error.message}`);
            }
            prompt();
          });
          return;
        case 'help':
          console.log(`
Commands:
  cache     - Demo cache performance (run same query 3 times)
  nlq       - Demo natural language queries
  analysis  - Demo analytical queries
  query     - Enter your own query
  exit      - Exit the demo
          `);
          break;
        case 'exit':
          console.log('\nThank you for trying FACT Demo! 👋');
          process.exit(0);
        default:
          if (cmd) {
            console.log(`Unknown command: ${cmd}. Type 'help' for commands.`);
          }
      }
      prompt();
    });
  };
  
  prompt();
}

// Validate FACT is available
async function validateFACT() {
  console.log('🔍 Checking FACT installation...');
  
  try {
    const validation = await fact.validate();
    if (validation.valid) {
      console.log('✅ FACT is ready!');
      return true;
    } else {
      console.error('❌ FACT validation failed');
      console.log('Please run: npm run setup');
      return false;
    }
  } catch (error) {
    console.error('❌ Cannot connect to FACT');
    console.log('Please ensure FACT is installed and configured');
    console.log('Run: npm run setup');
    return false;
  }
}

// Main
async function main() {
  // Check if FACT is available
  const isValid = await validateFACT();
  if (!isValid) {
    process.exit(1);
  }
  
  // Start interactive mode
  await interactiveMode();
}

if (require.main === module) {
  main().catch(console.error);
}

module.exports = { fact, runDemo };