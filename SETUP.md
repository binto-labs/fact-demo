# FACT Demo Setup Guide

## 🎯 Repository Structure Decision

You have several options for setting up the FACT demo:

## Option 1: Git Submodule (Recommended for Development)

```bash
cd /workspaces/fact-demo
git submodule add https://github.com/ruvnet/FACT.git lib/fact
git submodule init
git submodule update
```

**Pros:**
- Direct access to FACT source code
- Easy to update FACT version
- Can contribute back to FACT

**Cons:**
- Requires submodule management
- Larger repository size

## Option 2: NPM Dependency (Recommended for Production)

```bash
# When FACT is published to npm
npm install fact-core

# Or install from GitHub
npm install github:ruvnet/FACT
```

**Pros:**
- Clean separation
- Standard dependency management
- Smaller demo repository

**Cons:**
- Need to publish FACT to npm
- Less flexibility for modifications

## Option 3: Local Link (Best for Active Development)

```bash
# In FACT repository
cd /workspaces/FACT
npm link

# In demo repository
cd /workspaces/fact-demo
npm link fact-core
```

**Pros:**
- Live updates from FACT changes
- No duplication
- Fast iteration

**Cons:**
- Only works locally
- Requires both repos present

## 📦 Current Setup

The demo is structured to work with any approach. The integration layer (`src/core/fact-integration.js`) has comments showing how to import from each setup.

## 🚀 Quick Start with Submodule

```bash
# Set up FACT as submodule
cd /workspaces/fact-demo
git submodule add https://github.com/ruvnet/FACT.git lib/fact

# Install dependencies
npm install

# Copy example environment
cat > .env << EOF
ANTHROPIC_API_KEY=your-api-key-here
NODE_ENV=development
CACHE_STRATEGY=lru
MAX_CACHE_MEMORY=104857600
EOF

# Run the demo
npm run dev
```

## 🔄 Switching Between Approaches

### From Submodule to NPM:
1. Remove submodule: `git submodule deinit -f lib/fact`
2. Install npm package: `npm install fact-core`
3. Update imports in `src/core/fact-integration.js`

### From NPM to Submodule:
1. Uninstall package: `npm uninstall fact-core`
2. Add submodule: `git submodule add https://github.com/ruvnet/FACT.git lib/fact`
3. Update imports in `src/core/fact-integration.js`

## 📁 File Organization

```
fact-demo/                 # Your demo application
├── src/                   # Demo source code
│   ├── core/             # FACT integration
│   ├── cache/            # Demo cache implementations
│   ├── query/            # Query processing demos
│   ├── data/             # Data loaders
│   └── demos/            # Demo scenarios
├── lib/                  # External libraries
│   └── fact/             # FACT submodule (if using Option 1)
├── docs/                 # All specifications
└── qa/                   # Quality assurance

/workspaces/FACT/         # Original FACT repository (unchanged)
```

## 🎯 Next Steps

1. **Choose your integration approach** (submodule recommended for now)
2. **Set up environment variables**
3. **Run quality agents initialization**
4. **Start implementing demos with TDD**

## 💡 Tips

- Keep FACT fork clean - don't add demo code there
- All demo code lives in `fact-demo` repository
- Use swarm agents for implementation
- Follow London School TDD practices
- Run quality gates before commits

---

Ready to build? Choose your approach and let's implement the demo!