#!/bin/bash

echo "🚀 Setting up FACT Demo in GitHub Codespaces"
echo "============================================"

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if in Codespaces
if [ "$CODESPACES" != "true" ]; then
    echo -e "${YELLOW}⚠️  Not in GitHub Codespaces. This script is optimized for Codespaces.${NC}"
    echo "Continue anyway? (y/n)"
    read -r response
    if [ "$response" != "y" ]; then
        exit 1
    fi
fi

echo -e "${BLUE}📁 Current directory: $(pwd)${NC}"

# Option 1: Use FACT as local dependency (within Codespace)
echo -e "\n${GREEN}Option 1: Local Development Setup${NC}"
echo "This keeps everything in the current Codespace"
echo "Perfect for development and testing"

setup_local() {
    echo -e "${BLUE}Setting up local development...${NC}"
    
    # Create symlink to FACT
    if [ ! -L "lib/fact" ]; then
        mkdir -p lib
        ln -s /workspaces/FACT lib/fact
        echo -e "${GREEN}✅ Created symlink to FACT${NC}"
    else
        echo -e "${YELLOW}ℹ️  Symlink already exists${NC}"
    fi
    
    # Install dependencies
    echo -e "${BLUE}Installing dependencies...${NC}"
    npm install
    
    # Set up environment
    if [ ! -f .env ]; then
        echo -e "${BLUE}Creating .env file...${NC}"
        cat > .env << EOF
# FACT Demo Environment Variables
NODE_ENV=development
CACHE_STRATEGY=lru
MAX_CACHE_MEMORY=104857600
# Add your Anthropic API key below:
ANTHROPIC_API_KEY=
EOF
        echo -e "${GREEN}✅ Created .env file${NC}"
        echo -e "${YELLOW}⚠️  Don't forget to add your Anthropic API key to .env${NC}"
    fi
    
    echo -e "${GREEN}✅ Local setup complete!${NC}"
}

# Option 2: Create new GitHub repository
echo -e "\n${GREEN}Option 2: Create New GitHub Repository${NC}"
echo "This creates a new repo: github.com/$GITHUB_USER/fact-demo"
echo "You can develop here and push changes"

create_github_repo() {
    echo -e "${BLUE}Creating GitHub repository...${NC}"
    
    # Check if gh is authenticated
    if ! gh auth status &>/dev/null; then
        echo -e "${YELLOW}Please authenticate with GitHub:${NC}"
        gh auth login
    fi
    
    # Create the repository
    read -p "Repository name (default: fact-demo): " repo_name
    repo_name=${repo_name:-fact-demo}
    
    read -p "Make repository public? (y/n, default: y): " is_public
    is_public=${is_public:-y}
    
    if [ "$is_public" = "y" ]; then
        visibility="--public"
    else
        visibility="--private"
    fi
    
    echo -e "${BLUE}Creating repository: $repo_name${NC}"
    gh repo create "$repo_name" $visibility --source=. --remote=origin --push
    
    if [ $? -eq 0 ]; then
        echo -e "${GREEN}✅ Repository created successfully!${NC}"
        echo -e "${GREEN}🔗 URL: https://github.com/$GITHUB_USER/$repo_name${NC}"
    else
        echo -e "${YELLOW}⚠️  Repository creation failed or already exists${NC}"
    fi
}

# Option 3: Use existing repo with submodule
echo -e "\n${GREEN}Option 3: Use Git Submodule${NC}"
echo "This adds FACT as a git submodule"

setup_submodule() {
    echo -e "${BLUE}Setting up FACT as submodule...${NC}"
    
    # Remove symlink if it exists
    if [ -L "lib/fact" ]; then
        rm lib/fact
    fi
    
    # Add submodule
    git submodule add https://github.com/ruvnet/FACT.git lib/fact
    git submodule init
    git submodule update
    
    echo -e "${GREEN}✅ Submodule setup complete!${NC}"
}

# Main menu
echo -e "\n${BLUE}Choose your setup option:${NC}"
echo "1) Local development (symlink to /workspaces/FACT)"
echo "2) Create new GitHub repository"
echo "3) Add FACT as git submodule"
echo "4) Run all setup steps (1 + 2)"
echo "5) Exit"

read -p "Enter choice (1-5): " choice

case $choice in
    1)
        setup_local
        ;;
    2)
        create_github_repo
        ;;
    3)
        setup_submodule
        ;;
    4)
        setup_local
        create_github_repo
        ;;
    5)
        echo "Exiting..."
        exit 0
        ;;
    *)
        echo -e "${YELLOW}Invalid choice${NC}"
        exit 1
        ;;
esac

# Final steps
echo -e "\n${GREEN}🎉 Setup complete!${NC}"
echo -e "${BLUE}Next steps:${NC}"
echo "1. Add your Anthropic API key to .env"
echo "2. Run: npm run qa:init"
echo "3. Run: npm run test:tdd"
echo "4. Run: npm run dev"
echo -e "\n${GREEN}Happy coding! 🚀${NC}"