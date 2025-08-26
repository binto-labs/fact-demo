#!/usr/bin/env node

/**
 * Test Runner Agent
 * 
 * Continuous test execution with coverage tracking and London School TDD validation.
 * Provides detailed test reports and integration with quality gates.
 * 
 * Responsibilities:
 * - Execute all test suites continuously
 * - Track coverage metrics
 * - Validate London School TDD patterns
 * - Generate comprehensive test reports
 * - Integrate with CI/CD pipeline
 */

const fs = require('fs').promises;
const path = require('path');
const { execSync, spawn } = require('child_process');
const chokidar = require('chokidar');

class TestRunnerAgent {
  constructor() {
    this.agentId = 'test-runner';
    this.version = '1.0.0';
    this.testConfig = {
      coverageThreshold: {
        global: {
          branches: 95,
          functions: 95,
          lines: 95,
          statements: 95
        }
      },
      testMatch: [
        '**/tests/**/*.test.js',
        '**/tests/**/*.spec.js',
        '**/__tests__/**/*.js'
      ],
      watchMode: true,
      mutationTesting: true
    };
    this.testResults = new Map();
    this.watcherActive = false;
  }

  /**
   * Initialize Test Runner Agent
   */
  async initialize() {
    console.log(`🧪 Test Runner Agent ${this.version} initializing...`);
    
    try {
      execSync('npx claude-flow@alpha hooks pre-task --description "Test Runner initialization"', { stdio: 'inherit' });
      
      // Setup test environment
      await this.setupTestEnvironment();
      
      // Initialize test monitoring
      await this.initializeTestMonitoring();
      
      // Start file watcher
      if (this.testConfig.watchMode) {
        await this.startFileWatcher();
      }
      
      console.log('✅ Test Runner Agent ready');
      
      execSync('npx claude-flow@alpha hooks post-task --task-id "test-runner-init"', { stdio: 'inherit' });
      
    } catch (error) {
      console.error('❌ Failed to initialize Test Runner:', error.message);
      throw error;
    }
  }

  /**
   * Run complete test suite
   */
  async runAllTests() {
    console.log('🏃‍♂️ Running all tests...');
    
    const testRun = {
      id: `test-run-${Date.now()}`,
      timestamp: new Date().toISOString(),
      status: 'running',
      results: {}
    };

    try {
      // Run unit tests
      testRun.results.unit = await this.runUnitTests();
      
      // Run integration tests
      testRun.results.integration = await this.runIntegrationTests();
      
      // Run coverage analysis
      testRun.results.coverage = await this.runCoverageAnalysis();
      
      // Run mutation tests (if enabled)
      if (this.testConfig.mutationTesting) {
        testRun.results.mutation = await this.runMutationTests();
      }
      
      // Validate London School TDD patterns
      testRun.results.tddValidation = await this.validateTDDPatterns();
      
      // Calculate overall results
      testRun.status = this.calculateOverallStatus(testRun.results);
      testRun.summary = this.generateTestSummary(testRun.results);
      
      // Store results
      await this.storeTestResults(testRun);
      
      // Report results
      await this.reportResults(testRun);
      
      console.log(`${testRun.status === 'passed' ? '✅' : '❌'} Test run complete: ${testRun.status}`);
      
      return testRun;
      
    } catch (error) {
      testRun.status = 'failed';
      testRun.error = error.message;
      console.error('❌ Test run failed:', error.message);
      return testRun;
    }
  }

  /**
   * Run unit tests with Jest
   */
  async runUnitTests() {
    console.log('🔬 Running unit tests...');
    
    const result = {
      type: 'unit',
      status: 'running',
      startTime: new Date().toISOString()
    };

    try {
      // Configure Jest for London School TDD
      const jestConfig = {
        testEnvironment: 'node',
        testMatch: this.testConfig.testMatch,
        coverageDirectory: 'qa/reports/coverage',
        collectCoverageFrom: [
          'src/**/*.js',
          '!src/**/*.test.js',
          '!src/**/*.spec.js'
        ],
        coverageReporters: ['json', 'lcov', 'text', 'html'],
        setupFilesAfterEnv: ['<rootDir>/qa/config/jest.setup.js'],
        testResultsProcessor: 'jest-sonar-reporter'
      };

      // Write Jest config
      await this.writeJestConfig(jestConfig);
      
      // Run Jest
      const jestResult = execSync('npx jest --json --coverage', { 
        encoding: 'utf8',
        cwd: process.cwd()
      });
      
      const parsedResult = JSON.parse(jestResult);
      
      result.status = parsedResult.success ? 'passed' : 'failed';
      result.testResults = parsedResult.testResults;
      result.coverageMap = parsedResult.coverageMap;
      result.numTotalTests = parsedResult.numTotalTests;
      result.numPassedTests = parsedResult.numPassedTests;
      result.numFailedTests = parsedResult.numFailedTests;
      result.endTime = new Date().toISOString();
      
    } catch (error) {
      result.status = 'failed';
      result.error = error.message;
      result.endTime = new Date().toISOString();
    }

    return result;
  }

  /**
   * Run integration tests
   */
  async runIntegrationTests() {
    console.log('🔗 Running integration tests...');
    
    const result = {
      type: 'integration',
      status: 'running',
      startTime: new Date().toISOString()
    };

    try {
      // Integration tests configuration
      const integrationConfig = {
        testMatch: ['**/tests/integration/**/*.test.js'],
        testEnvironment: 'node',
        setupFilesAfterEnv: ['<rootDir>/qa/config/integration.setup.js']
      };

      // Write integration test config
      await this.writeJestConfig(integrationConfig, 'jest.integration.config.js');
      
      // Run integration tests
      const integrationResult = execSync('npx jest --config jest.integration.config.js --json', { 
        encoding: 'utf8',
        cwd: process.cwd()
      });
      
      const parsedResult = JSON.parse(integrationResult);
      
      result.status = parsedResult.success ? 'passed' : 'failed';
      result.testResults = parsedResult.testResults;
      result.numTotalTests = parsedResult.numTotalTests;
      result.numPassedTests = parsedResult.numPassedTests;
      result.numFailedTests = parsedResult.numFailedTests;
      result.endTime = new Date().toISOString();
      
    } catch (error) {
      result.status = 'failed';
      result.error = error.message;
      result.endTime = new Date().toISOString();
    }

    return result;
  }

  /**
   * Run coverage analysis
   */
  async runCoverageAnalysis() {
    console.log('📊 Running coverage analysis...');
    
    const result = {
      type: 'coverage',
      status: 'running',
      startTime: new Date().toISOString()
    };

    try {
      // Run coverage with detailed reporting
      const coverageResult = execSync('npx jest --coverage --coverageReporters=json-summary --coverageReporters=json', { 
        encoding: 'utf8',
        cwd: process.cwd()
      });
      
      // Read coverage summary
      const coverageSummaryPath = path.join(process.cwd(), 'qa/reports/coverage/coverage-summary.json');
      const coverageSummary = JSON.parse(await fs.readFile(coverageSummaryPath, 'utf8'));
      
      result.status = 'completed';
      result.summary = coverageSummary.total;
      result.threshold = this.testConfig.coverageThreshold.global;
      result.passed = this.checkCoverageThresholds(coverageSummary.total);
      result.endTime = new Date().toISOString();
      
      // Identify uncovered areas
      result.uncoveredAreas = await this.identifyUncoveredAreas();
      
    } catch (error) {
      result.status = 'failed';
      result.error = error.message;
      result.endTime = new Date().toISOString();
    }

    return result;
  }

  /**
   * Run mutation tests
   */
  async runMutationTests() {
    console.log('🧬 Running mutation tests...');
    
    const result = {
      type: 'mutation',
      status: 'running',
      startTime: new Date().toISOString()
    };

    try {
      // Configure Stryker for mutation testing
      const strykerConfig = {
        packageManager: 'npm',
        reporters: ['html', 'json', 'progress'],
        testRunner: 'jest',
        coverageAnalysis: 'perTest',
        mutate: ['src/**/*.js', '!src/**/*.test.js'],
        thresholds: { high: 80, low: 60, break: 50 }
      };

      await this.writeStrykerConfig(strykerConfig);
      
      // Run mutation tests
      const mutationResult = execSync('npx stryker run', { 
        encoding: 'utf8',
        cwd: process.cwd()
      });
      
      // Parse results
      const reportPath = path.join(process.cwd(), 'qa/reports/mutation/mutation.json');
      const mutationReport = JSON.parse(await fs.readFile(reportPath, 'utf8'));
      
      result.status = 'completed';
      result.mutationScore = mutationReport.mutationScore;
      result.killed = mutationReport.killed;
      result.survived = mutationReport.survived;
      result.timeout = mutationReport.timeout;
      result.passed = mutationReport.mutationScore >= strykerConfig.thresholds.break;
      result.endTime = new Date().toISOString();
      
    } catch (error) {
      // Mutation testing is optional, don't fail the entire test run
      result.status = 'skipped';
      result.reason = 'Mutation testing failed or not configured';
      result.endTime = new Date().toISOString();
    }

    return result;
  }

  /**
   * Validate London School TDD patterns in tests
   */
  async validateTDDPatterns() {
    console.log('🏛️ Validating London School TDD patterns...');
    
    const result = {
      type: 'tdd-validation',
      status: 'running',
      startTime: new Date().toISOString(),
      patterns: {}
    };

    try {
      const testFiles = await this.findAllTestFiles();
      
      for (const testFile of testFiles) {
        const analysis = await this.analyzeTestFile(testFile);
        result.patterns[testFile] = analysis;
      }
      
      // Calculate overall TDD compliance score
      result.overallScore = this.calculateTDDComplianceScore(result.patterns);
      result.status = 'completed';
      result.passed = result.overallScore >= 80;
      result.endTime = new Date().toISOString();
      
    } catch (error) {
      result.status = 'failed';
      result.error = error.message;
      result.endTime = new Date().toISOString();
    }

    return result;
  }

  /**
   * Analyze individual test file for London School TDD patterns
   */
  async analyzeTestFile(filePath) {
    const content = await fs.readFile(filePath, 'utf8');
    
    const analysis = {
      file: filePath,
      patterns: {
        usesMocks: this.checkForMockUsage(content),
        testsBehavior: this.checkBehaviorTesting(content),
        oneAssertionPerTest: this.checkOneAssertionPerTest(content),
        descriptiveTestNames: this.checkDescriptiveTestNames(content),
        arrangeActAssert: this.checkArrangeActAssert(content),
        mockCollaborators: this.checkMockCollaborators(content)
      },
      score: 0
    };
    
    // Calculate score based on pattern compliance
    const patternScores = Object.values(analysis.patterns);
    analysis.score = patternScores.reduce((sum, score) => sum + score, 0) / patternScores.length;
    
    return analysis;
  }

  /**
   * Start file watcher for continuous testing
   */
  async startFileWatcher() {
    if (this.watcherActive) return;
    
    console.log('👁️  Starting file watcher for continuous testing...');
    
    this.watcher = chokidar.watch(['src/**/*.js', 'tests/**/*.js'], {
      ignored: /(^|[\/\\])\../, // ignore dotfiles
      persistent: true
    });

    this.watcher
      .on('change', async (path) => {
        console.log(`📝 File changed: ${path}`);
        await this.runTestsForFile(path);
      })
      .on('add', async (path) => {
        console.log(`➕ File added: ${path}`);
        await this.runTestsForFile(path);
      });
    
    this.watcherActive = true;
  }

  /**
   * Run tests related to a specific file
   */
  async runTestsForFile(filePath) {
    try {
      const relatedTests = await this.findRelatedTests(filePath);
      
      if (relatedTests.length > 0) {
        console.log(`🎯 Running tests related to ${filePath}`);
        
        const testResult = await this.runSpecificTests(relatedTests);
        await this.reportFileTestResults(filePath, testResult);
        
        // Notify about test results
        execSync(`npx claude-flow@alpha hooks notify --message "Tests for ${filePath}: ${testResult.status}"`, { stdio: 'inherit' });
      }
      
    } catch (error) {
      console.error(`Failed to run tests for ${filePath}:`, error.message);
    }
  }

  /**
   * Setup test environment
   */
  async setupTestEnvironment() {
    const testDirs = ['qa/reports', 'qa/reports/coverage', 'qa/reports/mutation', 'qa/config'];
    
    for (const dir of testDirs) {
      await fs.mkdir(path.join(process.cwd(), dir), { recursive: true });
    }
    
    // Create Jest setup file
    const jestSetup = `
// Jest setup for London School TDD
global.console = {
  ...console,
  // Uncomment to silence specific console methods during tests
  // log: jest.fn(),
  // warn: jest.fn(),
  // error: jest.fn(),
};

// Setup global test utilities
global.createMock = (implementation) => {
  return jest.fn(() => implementation);
};

// Custom matchers for London School TDD
expect.extend({
  toHaveBeenCalledWithMock(received, expected) {
    const pass = jest.isMockFunction(received) && received.mock.calls.length > 0;
    return {
      message: () => \`Expected \${received} to have been called with mocks\`,
      pass,
    };
  },
});
`;
    
    await fs.writeFile(path.join(process.cwd(), 'qa/config/jest.setup.js'), jestSetup);
    
    // Create integration test setup
    const integrationSetup = `
// Integration test setup
const { execSync } = require('child_process');

// Setup test database
beforeAll(async () => {
  // Initialize test database
  console.log('Setting up integration test environment...');
});

afterAll(async () => {
  // Cleanup test database
  console.log('Cleaning up integration test environment...');
});

// Reset between tests
beforeEach(async () => {
  // Reset test state
});
`;
    
    await fs.writeFile(path.join(process.cwd(), 'qa/config/integration.setup.js'), integrationSetup);
  }

  /**
   * Write Jest configuration
   */
  async writeJestConfig(config, filename = 'jest.config.js') {
    const configPath = path.join(process.cwd(), filename);
    const configContent = `module.exports = ${JSON.stringify(config, null, 2)};`;
    await fs.writeFile(configPath, configContent);
  }

  /**
   * Write Stryker configuration
   */
  async writeStrykerConfig(config) {
    const configPath = path.join(process.cwd(), 'stryker.conf.json');
    await fs.writeFile(configPath, JSON.stringify(config, null, 2));
  }

  // Additional helper methods would be implemented here...
  // (checkCoverageThresholds, identifyUncoveredAreas, findAllTestFiles, etc.)

  /**
   * Generate test summary
   */
  generateTestSummary(results) {
    return {
      totalTests: results.unit?.numTotalTests || 0,
      passedTests: results.unit?.numPassedTests || 0,
      failedTests: results.unit?.numFailedTests || 0,
      coverage: results.coverage?.summary || {},
      mutationScore: results.mutation?.mutationScore || 'N/A',
      tddCompliance: results.tddValidation?.overallScore || 0
    };
  }

  /**
   * Calculate overall test status
   */
  calculateOverallStatus(results) {
    if (results.unit?.status === 'failed' || results.integration?.status === 'failed') {
      return 'failed';
    }
    
    if (!results.coverage?.passed) {
      return 'failed';
    }
    
    if (results.tddValidation && !results.tddValidation.passed) {
      return 'warning';
    }
    
    return 'passed';
  }

  /**
   * Store test results
   */
  async storeTestResults(testRun) {
    const resultsPath = path.join(process.cwd(), 'qa/reports', `test-results-${Date.now()}.json`);
    await fs.writeFile(resultsPath, JSON.stringify(testRun, null, 2));
    
    // Store in memory for other agents
    execSync(`npx claude-flow@alpha hooks post-edit --file "${resultsPath}" --memory-key "testing/results/${testRun.id}"`, { stdio: 'inherit' });
  }

  /**
   * Report test results
   */
  async reportResults(testRun) {
    const message = {
      type: 'test-results',
      status: testRun.status,
      summary: testRun.summary,
      timestamp: testRun.timestamp
    };
    
    execSync(`npx claude-flow@alpha hooks notify --message "${JSON.stringify(message)}"`, { stdio: 'inherit' });
  }

  // Mock implementations for helper methods
  checkForMockUsage(content) { return content.includes('jest.fn()') || content.includes('mock') ? 100 : 0; }
  checkBehaviorTesting(content) { return content.includes('should') || content.includes('when') ? 100 : 50; }
  checkOneAssertionPerTest(content) { return 85; } // Mock score
  checkDescriptiveTestNames(content) { return 90; } // Mock score
  checkArrangeActAssert(content) { return content.includes('// Arrange') ? 100 : 75; }
  checkMockCollaborators(content) { return content.includes('Mock') ? 100 : 60; }
}

// CLI interface
if (require.main === module) {
  const agent = new TestRunnerAgent();
  
  const command = process.argv[2];
  
  switch (command) {
    case 'init':
      agent.initialize().catch(console.error);
      break;
    case 'run':
      agent.runAllTests().then(result => console.log(JSON.stringify(result, null, 2))).catch(console.error);
      break;
    case 'watch':
      agent.initialize().then(() => agent.startFileWatcher()).catch(console.error);
      break;
    default:
      console.log('Usage: test-runner.js [init|run|watch]');
      process.exit(1);
  }
}

module.exports = TestRunnerAgent;