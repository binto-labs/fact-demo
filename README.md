# FACT Demo Application

> Transform your spreadsheet chaos into intelligent data queries with FACT's cache-first architecture

## 🎯 Purpose

This demo showcases how small businesses can transform from:
- 📊 **Multiple disconnected spreadsheets** → 🧠 **Unified intelligent queries**
- ⏰ **Hours of manual analysis** → ⚡ **Sub-100ms responses**
- 💸 **Expensive BI tools** → 💰 **90% cost reduction**

## 🏗️ Architecture

```
fact-demo/
├── src/
│   ├── core/           # FACT integration layer
│   ├── cache/          # Cache implementation (TDD)
│   ├── query/          # Natural language processor
│   ├── data/           # Dataset loaders
│   ├── ui/             # Demo interface
│   └── demos/          # Demo scenarios
├── qa/                 # Quality assurance agents
├── tests/              # London School TDD tests
├── datasets/           # Sample business data
└── docs/              # Specifications & architecture
```

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- npm or yarn
- Redis (optional for distributed cache)

### Installation

```bash
# Clone the demo repository
git clone https://github.com/yourusername/fact-demo.git
cd fact-demo

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env
# Add your Anthropic API key to .env

# Initialize quality agents
npm run qa:init

# Start the demo
npm run dev
```

## 📊 Demo Scenarios

### 1. Spreadsheet Transformation
```bash
npm run demo:spreadsheet
```
Shows transformation from multiple Excel files to unified queries.

### 2. Cache Performance
```bash
npm run demo:cache
```
Demonstrates 90% cost reduction with intelligent caching.

### 3. Natural Language Queries
```bash
npm run demo:queries
```
Interactive demo of business questions answered instantly.

## 🧪 Development with London School TDD

```bash
# Run tests in TDD watch mode
npm run test:tdd

# Run quality assessment
npm run qa:assess

# Initialize swarm agents
npm run swarm:init
```

## 📁 Using FACT Core

This demo uses FACT as a dependency. There are three ways to integrate:

### Option 1: NPM Dependency (Recommended for production)
```json
{
  "dependencies": {
    "fact-core": "github:ruvnet/FACT"
  }
}
```

### Option 2: Local Development Link
```bash
# In FACT directory
cd /workspaces/FACT
npm link

# In demo directory
cd /workspaces/fact-demo
npm link fact-core
```

### Option 3: Git Submodule
```bash
git submodule add https://github.com/ruvnet/FACT.git lib/fact
```

## 🎯 Key Features Demonstrated

- **Sub-100ms Responses**: Cache-first architecture
- **Natural Language**: No SQL knowledge required
- **Cost Reduction**: 90% savings vs traditional RAG
- **Small Business Focus**: Spreadsheet to intelligence
- **London School TDD**: 95%+ test coverage
- **Quality Gates**: Automated quality enforcement

## 🤖 Swarm Agents

The demo uses specialized agents:
- **Cache Implementation Agent**: TDD-driven cache
- **Query Processor Agent**: NL to SQL conversion
- **Data Loader Agent**: Dataset ingestion
- **Quality Gatekeeper**: Enforces standards
- **Performance Monitor**: Validates metrics

## 📈 Datasets

Includes sample datasets perfect for small businesses:
- **Superstore Sales**: 9,994 retail transactions
- **Restaurant Operations**: Cost and sales data
- **Customer Analytics**: Behavior patterns
- **Inventory Management**: Stock levels and reorders

## 🔒 Security

- Input validation and sanitization
- SQL injection prevention
- Read-only database access
- Comprehensive audit logging
- Environment-based secrets

## 📚 Documentation

- [Swarm Specification](docs/FACT-Demo-Swarm-Specification.md)
- [Architecture Diagrams](docs/FACT-Demo-Architecture-Diagrams.md)
- [TDD Pseudocode](docs/FACT-Demo-Pseudocode-TDD.md)
- [Demo Script](docs/FACT-Demo-Script-SP500.md)

## 🚀 Deployment

```bash
# Build for production
npm run build

# Run production server
npm start
```

## 📝 License

MIT

## 🤝 Contributing

This is a demo application showcasing FACT capabilities. For contributions to FACT core, please visit [github.com/ruvnet/FACT](https://github.com/ruvnet/FACT).

---

Built with ❤️ using FACT's cache-first architecture