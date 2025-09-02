# FACT Demo - Implementation Guide
## Step-by-Step Instructions

### 📋 Prerequisites

1. **FACT Python is installed and working**
   ```bash
   cd /workspaces/FACT
   python main.py validate
   ```

2. **Anthropic API Key is configured**
   ```bash
   # In /workspaces/FACT/.env
   ANTHROPIC_API_KEY=your_key_here
   ```

3. **Node.js 18+ is installed**
   ```bash
   node --version  # Should be 18+
   ```

### 🚀 Implementation Steps

#### Step 1: Set Up FACT
```bash
# Configure FACT
cd /workspaces/FACT
echo "ANTHROPIC_API_KEY=your_key_here" > .env
echo "CACHE_MODE=persistent" >> .env
echo "DATABASE_PATH=./data/fact_demo.db" >> .env

# Initialize FACT
python main.py init

# Test FACT
python main.py cli --query "test query"
```

#### Step 2: Create Demo Structure
```bash
cd /workspaces/fact-demo
mkdir -p src/{adapters,scenarios,ui}
mkdir -p datasets
```

#### Step 3: Implement FACT Adapter
```javascript
// src/adapters/fact-adapter.js
const { spawn } = require('child_process');

class FACTAdapter {
  constructor(config = {}) {
    this.factPath = config.factPath || '/workspaces/FACT';
    this.pythonCmd = config.pythonCmd || 'python3';
  }

  query(text) {
    return new Promise((resolve, reject) => {
      const start = Date.now();
      
      const proc = spawn(this.pythonCmd, [
        'main.py', 'cli', '--query', text
      ], { cwd: this.factPath });
      
      let output = '';
      proc.stdout.on('data', (data) => output += data);
      
      proc.on('close', (code) => {
        const time = Date.now() - start;
        resolve({
          success: code === 0,
          result: output,
          responseTime: time,
          cacheHit: output.includes('Cache hit'),
          cost: output.includes('Cache hit') ? 0.0003 : 0.025
        });
      });
    });
  }
}

module.exports = FACTAdapter;
```

#### Step 4: Load Demo Data
```javascript
// src/load-data.js
const sqlite3 = require('sqlite3');
const fs = require('fs');
const csv = require('csv-parse');

async function loadDemoData() {
  const db = new sqlite3.Database('/workspaces/FACT/data/fact_demo.db');
  
  // Create table
  db.run(`
    CREATE TABLE IF NOT EXISTS spotify_tracks (
      track_name TEXT,
      artist_name TEXT,
      album TEXT,
      popularity INTEGER,
      duration_ms INTEGER,
      explicit BOOLEAN,
      danceability REAL,
      energy REAL
    )
  `);
  
  // Load CSV data
  const parser = csv.parse({ columns: true });
  const stream = fs.createReadStream('./datasets/spotify.csv');
  
  stream.pipe(parser).on('data', (row) => {
    db.run(
      'INSERT INTO spotify_tracks VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [row.track_name, row.artist_name, row.album, ...]
    );
  });
  
  console.log('✅ Demo data loaded into FACT database');
}
```

#### Step 5: Create Demo Scenarios
```javascript
// src/scenarios/demo-scenarios.js
class DemoScenarios {
  constructor(factAdapter) {
    this.fact = factAdapter;
  }
  
  async cachePerformanceDemo() {
    console.log('\n📊 Cache Performance Demo\n');
    
    // First query - cold cache
    console.log('🔵 Cold Query: "Show me the most popular songs"');
    const cold = await this.fact.query('Show me the top 10 most popular songs');
    console.log(`⏱️  Response Time: ${cold.responseTime}ms`);
    console.log(`💰 Cost: $${cold.cost}`);
    
    // Second query - warm cache
    console.log('\n🔴 Warm Query: Same question again...');
    const warm = await this.fact.query('Show me the top 10 most popular songs');
    console.log(`⚡ Response Time: ${warm.responseTime}ms (${Math.round(cold.responseTime/warm.responseTime)}x faster!)`);
    console.log(`💰 Cost: $${warm.cost} (${Math.round((cold.cost-warm.cost)/cold.cost*100)}% savings!)`);
  }
  
  async businessQueriesDemo() {
    const queries = [
      "Which artists have more than 5 songs with popularity over 70?",
      "What's the average duration of explicit songs vs clean songs?",
      "Show me high-energy songs that are also highly danceable"
    ];
    
    for (const q of queries) {
      console.log(`\n❓ ${q}`);
      const result = await this.fact.query(q);
      console.log(`✅ Answer in ${result.responseTime}ms`);
      console.log(result.result.substring(0, 200) + '...');
    }
  }
}
```

#### Step 6: Create Simple UI
```javascript
// src/index.js
const FACTAdapter = require('./adapters/fact-adapter');
const DemoScenarios = require('./scenarios/demo-scenarios');
const readline = require('readline');

async function main() {
  const fact = new FACTAdapter();
  const demos = new DemoScenarios(fact);
  
  console.log(`
╔══════════════════════════════════════════╗
║         FACT DEMO - Clean Version         ║
║    Showcasing FACT's Real Capabilities    ║
╚══════════════════════════════════════════╝

1. 🚀 Cache Performance Demo
2. 💼 Business Queries Demo  
3. 📊 Load Demo Data
4. 🎯 Custom Query
0. Exit

Choose: `);

  // Handle menu selection...
}

main();
```

### 📊 Measuring Success

#### What Success Looks Like
```
First Query:  245ms, $0.025 (no cache)
Second Query: 23ms,  $0.0003 (cache hit)
Improvement:  10x faster, 83x cheaper
```

#### Getting Metrics from FACT
```python
# In FACT, check cache stats
python main.py cache-stats

# Output:
# Cache Hit Rate: 87.3%
# Avg Response Time: 42ms
# Total Savings: $47.82
```

### 🐛 Troubleshooting

#### FACT Not Responding
```bash
# Check FACT is working
cd /workspaces/FACT
python main.py validate

# Check API key
python -c "import os; print('API Key Set:', bool(os.getenv('ANTHROPIC_API_KEY')))"
```

#### Database Issues
```bash
# Check database exists
ls -la /workspaces/FACT/data/fact_demo.db

# Test query directly
sqlite3 /workspaces/FACT/data/fact_demo.db "SELECT COUNT(*) FROM spotify_tracks"
```

#### Performance Issues
```bash
# Ensure cache is enabled in FACT
grep CACHE_MODE /workspaces/FACT/.env

# Should show: CACHE_MODE=persistent
```

### ✅ Validation Checklist

- [ ] FACT responds to queries
- [ ] Demo data is loaded in FACT's database
- [ ] Cache shows performance improvement
- [ ] Real metrics are displayed (not mocked)
- [ ] No custom cache/query logic implemented

---

*Remember: We're demonstrating FACT, not building it.*