#!/usr/bin/env node

/**
 * Pre-Task Hook
 * 
 * Executes before any agent starts working on a task.
 * Sets up quality tracking, validates agent boundaries, and initializes TDD requirements.
 */

const fs = require('fs').promises;
const path = require('path');
const { execSync } = require('child_process');

class PreTaskHook {
  constructor() {
    this.hookName = 'pre-task';
    this.version = '1.0.0';
  }

  async execute(taskData) {
    console.log(`🚀 Pre-task hook executing for task: ${taskData.taskId}`);
    
    try {
      // Validate agent boundaries
      await this.validateAgentBoundaries(taskData);
      
      // Check TDD requirements
      await this.checkTDDRequirements(taskData);
      
      // Initialize quality tracking
      await this.initializeQualityTracking(taskData);
      
      // Setup mock frameworks
      await this.setupMockFrameworks(taskData);
      
      // Validate task specification
      await this.validateTaskSpecification(taskData);
      
      console.log('✅ Pre-task validation complete');
      
      return {
        status: 'success',
        message: 'Pre-task validation passed',
        taskId: taskData.taskId,
        timestamp: new Date().toISOString()
      };
      
    } catch (error) {
      console.error('❌ Pre-task validation failed:', error.message);
      
      return {
        status: 'failed',
        message: error.message,
        taskId: taskData.taskId,
        timestamp: new Date().toISOString()
      };
    }
  }

  async validateAgentBoundaries(taskData) {
    console.log('  🔒 Validating agent boundaries...');
    
    const boundaries = {
      'quality-gatekeeper': {
        canWrite: false,
        allowedPaths: ['qa/reports', 'qa/evaluations'],
        forbidden: ['src/', 'tests/', 'package.json']
      },
      'test-runner': {
        canWrite: false,
        allowedPaths: ['qa/reports', 'tests/'],
        forbidden: ['src/', 'package.json']
      },
      'performance-monitor': {
        canWrite: false,
        allowedPaths: ['qa/reports/performance'],
        forbidden: ['src/', 'tests/', 'package.json']
      },
      'security-auditor': {
        canWrite: false,
        allowedPaths: ['qa/reports/security'],
        forbidden: ['src/', 'tests/', 'package.json']
      }
    };

    const agentBoundary = boundaries[taskData.agentId];
    if (!agentBoundary) {
      throw new Error(`Unknown agent: ${taskData.agentId}`);
    }

    // Validate task doesn't violate boundaries
    if (taskData.targetFiles) {
      for (const file of taskData.targetFiles) {
        const isAllowed = agentBoundary.allowedPaths.some(path => file.startsWith(path));
        const isForbidden = agentBoundary.forbidden.some(path => file.startsWith(path));
        
        if (isForbidden || (!isAllowed && taskData.agentId.includes('quality') || taskData.agentId.includes('security'))) {
          throw new Error(`Agent ${taskData.agentId} is not allowed to access ${file}`);
        }
      }
    }
  }

  async checkTDDRequirements(taskData) {
    console.log('  🧪 Checking TDD requirements...');
    
    if (taskData.type === 'implementation') {
      // Ensure test specifications exist
      const testSpecPath = taskData.testSpecificationPath;
      if (!testSpecPath) {
        throw new Error('Implementation tasks require test specifications');
      }
      
      try {
        await fs.access(testSpecPath);
      } catch {
        throw new Error(`Test specification not found: ${testSpecPath}`);
      }
      
      // Validate London School TDD patterns are defined
      const testSpec = await fs.readFile(testSpecPath, 'utf8');
      if (!testSpec.includes('mock') && !testSpec.includes('stub')) {
        console.warn('⚠️  Test specification should include mock/stub definitions for London School TDD');
      }
    }
  }

  async initializeQualityTracking(taskData) {
    console.log('  📊 Initializing quality tracking...');
    
    const trackingData = {
      taskId: taskData.taskId,
      agentId: taskData.agentId,
      startTime: new Date().toISOString(),
      type: taskData.type,
      specification: taskData.specification || {},
      qualityGates: {
        tddCompliance: 'pending',
        testCoverage: 'pending',
        codeQuality: 'pending',
        security: 'pending',
        performance: 'pending'
      }
    };
    
    const trackingPath = path.join(process.cwd(), 'qa/tracking', `task-${taskData.taskId}.json`);
    await fs.mkdir(path.dirname(trackingPath), { recursive: true });
    await fs.writeFile(trackingPath, JSON.stringify(trackingData, null, 2));
    
    // Store in memory
    execSync(`npx claude-flow@alpha hooks post-edit --file "${trackingPath}" --memory-key "quality/tracking/${taskData.taskId}"`, { stdio: 'inherit' });
  }

  async setupMockFrameworks(taskData) {
    console.log('  🎭 Setting up mock frameworks...');
    
    if (taskData.type === 'implementation' || taskData.type === 'test') {
      // Ensure Jest is configured for London School TDD
      const jestConfig = {
        testEnvironment: 'node',
        clearMocks: true,
        restoreMocks: true,
        setupFilesAfterEnv: ['<rootDir>/qa/config/jest.setup.js']
      };
      
      const configPath = path.join(process.cwd(), 'jest.config.js');
      const configExists = await fs.access(configPath).then(() => true).catch(() => false);
      
      if (!configExists) {
        await fs.writeFile(configPath, `module.exports = ${JSON.stringify(jestConfig, null, 2)};`);
      }
      
      // Ensure mock setup file exists
      const mockSetupPath = path.join(process.cwd(), 'qa/config/jest.setup.js');
      const mockSetupExists = await fs.access(mockSetupPath).then(() => true).catch(() => false);
      
      if (!mockSetupExists) {
        const mockSetup = `
// London School TDD Mock Setup
global.createMock = (implementation) => {
  return jest.fn(() => implementation);
};

// Auto-mock external dependencies
jest.mock('fs', () => ({
  ...jest.requireActual('fs'),
  readFile: jest.fn(),
  writeFile: jest.fn(),
}));

// Custom matchers for London School TDD
expect.extend({
  toBeCalledWithMock(received, expected) {
    const pass = jest.isMockFunction(received) && received.mock.calls.length > 0;
    return {
      message: () => \`Expected \${received} to be called with mocks\`,
      pass,
    };
  },
});
`;
        
        await fs.mkdir(path.dirname(mockSetupPath), { recursive: true });
        await fs.writeFile(mockSetupPath, mockSetup);
      }
    }
  }

  async validateTaskSpecification(taskData) {
    console.log('  📋 Validating task specification...');
    
    const required = ['taskId', 'agentId', 'type'];
    for (const field of required) {
      if (!taskData[field]) {
        throw new Error(`Missing required field: ${field}`);
      }
    }
    
    if (taskData.type === 'implementation') {
      if (!taskData.specification) {
        throw new Error('Implementation tasks require specification');
      }
      
      if (!taskData.specification.acceptanceCriteria) {
        throw new Error('Implementation tasks require acceptance criteria');
      }
    }
    
    if (taskData.type === 'test') {
      if (!taskData.testTargets) {
        throw new Error('Test tasks require test targets');
      }
    }
  }
}

// CLI interface
if (require.main === module) {
  const hook = new PreTaskHook();
  
  const taskDataPath = process.argv[2];
  if (!taskDataPath) {
    console.error('Usage: pre-task.js <task-data-file>');
    process.exit(1);
  }
  
  fs.readFile(taskDataPath, 'utf8')
    .then(data => JSON.parse(data))
    .then(taskData => hook.execute(taskData))
    .then(result => {
      console.log(JSON.stringify(result, null, 2));
      process.exit(result.status === 'success' ? 0 : 1);
    })
    .catch(error => {
      console.error('Hook execution failed:', error.message);
      process.exit(1);
    });
}

module.exports = PreTaskHook;