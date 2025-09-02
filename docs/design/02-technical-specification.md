# FACT Demo - Technical Specification
## Minimal, Focused Implementation

### 🎯 Scope

#### In Scope
1. **Demo Interface** - Show FACT's capabilities visually
2. **Data Loading** - Populate FACT's database with real datasets
3. **Scenario Runner** - Execute compelling demonstrations
4. **Performance Display** - Visualize metrics from FACT

#### Out of Scope
- Any reimplementation of FACT core features
- Custom caching logic
- Direct LLM API calls
- SQL query generation

### 🔧 Technical Components

#### 1. FACT Adapter (`src/adapters/fact-adapter.js`)
**Purpose**: Simple wrapper to communicate with FACT Python

```javascript
class FACTAdapter {
  constructor() {
    this.factPath = process.env.FACT_PATH || '/workspaces/FACT';
  }
  
  async query(naturalLanguageQuery) {
    // Execute via CLI: python main.py query "..."
    // Return: { result, cacheHit, responseTime, cost }
  }
  
  async loadDataset(csvPath, tableName) {
    // Load CSV into FACT's SQLite database
  }
  
  async getMetrics() {
    // Get cache stats from FACT
  }
}
```

#### 2. Demo Runner (`src/demo-runner.js`)
**Purpose**: Orchestrate demonstration scenarios

```javascript
class DemoRunner {
  constructor(factAdapter) {
    this.fact = factAdapter;
  }
  
  async runSpreadsheetChaos() {
    // Show: Multiple queries that would take hours in Excel
    // Execute through FACT, show instant results
  }
  
  async runCacheDemo() {
    // Cold query: slow
    // Warm query: instant
    // Show cost savings
  }
  
  async runBusinessQueries() {
    // "Which customers haven't ordered in 6 months?"
    // "What's my profit margin by product category?"
  }
}
```

#### 3. Data Loader (`src/data-loader.js`)
**Purpose**: Load Hugging Face datasets into FACT's database

```javascript
class DataLoader {
  async loadFromHuggingFace(datasetName) {
    // Download dataset
    // Convert to SQLite format
    // Insert into FACT's database
  }
  
  async loadDemoDatasets() {
    // Load: Spotify tracks, Sales data, Customer data
  }
}
```

#### 4. UI Components (`src/ui/`)
**Purpose**: Visualize FACT's performance

- **Performance Dashboard**: Real-time metrics from FACT
- **Query Interface**: Natural language input → FACT → Results
- **Comparison View**: Before (manual) vs After (FACT)
- **Cost Calculator**: Show actual savings

### 🔌 Integration Points

#### FACT Configuration
```env
# .env file
ANTHROPIC_API_KEY=your_key_here
FACT_PATH=/workspaces/FACT
FACT_DATABASE=/workspaces/FACT/data/fact_demo.db
FACT_CACHE_MODE=persistent
```

#### FACT Initialization
```bash
# One-time setup
cd /workspaces/FACT
python main.py init
python main.py validate
```

#### Data Loading
```bash
# Load demo datasets into FACT
cd /workspaces/fact-demo
npm run load-data
```

#### Running Demo
```bash
# Start demo interface
npm start
# Opens menu → Select scenario → FACT executes → Display results
```

### 📦 Dependencies

#### Required
- `child_process` - Execute FACT Python
- `sqlite3` - Load data into FACT's database
- `express` - Web interface (optional)

#### NOT Required
- ❌ `@anthropic-ai/sdk` - FACT handles this
- ❌ `redis` - FACT handles caching
- ❌ Complex caching libraries - FACT handles this

### 🧪 Testing Strategy

#### What to Test
- ✅ FACT adapter correctly calls Python
- ✅ Data loads into correct database location
- ✅ Demo scenarios execute in sequence
- ✅ UI displays metrics correctly

#### What NOT to Test
- ❌ Cache hit/miss logic (FACT's responsibility)
- ❌ Query processing (FACT's responsibility)
- ❌ LLM responses (FACT's responsibility)

### 📊 Performance Requirements

All metrics come from FACT, we just display them:

- **Response Time**: Whatever FACT achieves (target < 100ms)
- **Cache Hit Rate**: Whatever FACT achieves (target > 85%)
- **Cost Reduction**: Whatever FACT achieves (target > 90%)

We measure FACT's actual performance, not simulate it.

### 🚀 Deployment

1. **Local Development**
   ```bash
   # Terminal 1: Run FACT
   cd /workspaces/FACT
   python main.py server
   
   # Terminal 2: Run Demo
   cd /workspaces/fact-demo
   npm start
   ```

2. **Docker Deployment**
   ```dockerfile
   # Simple Node.js container
   # Expects FACT to be running separately
   FROM node:18
   WORKDIR /app
   COPY . .
   RUN npm install
   CMD ["npm", "start"]
   ```

### 🔒 Security

- **API Keys**: Stored in FACT's configuration, not ours
- **SQL Injection**: FACT handles validation
- **Input Sanitization**: FACT handles this
- **Our Responsibility**: Don't expose FACT's internal paths or keys in UI

---

*Keep it simple. FACT does the work. We make it visible.*