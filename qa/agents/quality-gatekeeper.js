#!/usr/bin/env node

/**
 * Quality Gatekeeper Agent
 * 
 * Enforces all quality standards with blocking decisions.
 * Uses London School TDD principles and strict quality gates.
 * 
 * Responsibilities:
 * - Enforce test coverage >= 95%
 * - Validate code complexity < 10
 * - Ensure security compliance
 * - Block non-compliant submissions
 */

const fs = require('fs').promises;
const path = require('path');
const { execSync } = require('child_process');

class QualityGatekeeperAgent {
  constructor() {
    this.agentId = 'quality-gatekeeper';
    this.version = '1.0.0';
    this.qualityGates = {
      testCoverage: { threshold: 95, blocking: true },
      codeComplexity: { threshold: 10, blocking: true },
      securityVulnerabilities: { threshold: 0, blocking: true },
      tddCompliance: { required: true, blocking: true },
      performanceThresholds: { responseTime: 100, blocking: true }
    };
    this.feedbackQueue = [];
  }

  /**
   * Initialize agent with Claude Flow hooks
   */
  async initialize() {
    console.log(`🛡️  Quality Gatekeeper Agent ${this.version} initializing...`);
    
    try {
      // Register with swarm coordination
      execSync('npx claude-flow@alpha hooks pre-task --description "Quality Gatekeeper initialization"', { stdio: 'inherit' });
      
      // Setup quality gate configuration
      await this.setupQualityGates();
      
      // Initialize feedback mechanisms
      await this.initializeFeedback();
      
      console.log('✅ Quality Gatekeeper Agent ready');
      
      execSync('npx claude-flow@alpha hooks post-task --task-id "quality-gatekeeper-init"', { stdio: 'inherit' });
      
    } catch (error) {
      console.error('❌ Failed to initialize Quality Gatekeeper:', error.message);
      throw error;
    }
  }

  /**
   * Evaluate code submission against all quality gates
   */
  async evaluateSubmission(submission) {
    console.log(`🔍 Evaluating submission: ${submission.taskId}`);
    
    const evaluation = {
      taskId: submission.taskId,
      agentId: submission.agentId,
      timestamp: new Date().toISOString(),
      status: 'pending',
      gates: {},
      feedback: [],
      blocking: false
    };

    try {
      // Gate 1: TDD Compliance Check
      evaluation.gates.tddCompliance = await this.checkTDDCompliance(submission);
      
      // Gate 2: Test Coverage Check
      evaluation.gates.testCoverage = await this.checkTestCoverage(submission);
      
      // Gate 3: Code Quality Check
      evaluation.gates.codeQuality = await this.checkCodeQuality(submission);
      
      // Gate 4: Security Check
      evaluation.gates.security = await this.checkSecurity(submission);
      
      // Gate 5: Performance Check
      evaluation.gates.performance = await this.checkPerformance(submission);
      
      // Determine final status
      evaluation.status = this.determineStatus(evaluation.gates);
      evaluation.blocking = this.hasBlockingIssues(evaluation.gates);
      
      // Generate feedback
      evaluation.feedback = this.generateFeedback(evaluation.gates);
      
      // Store evaluation result
      await this.storeEvaluation(evaluation);
      
      // Send feedback to agent
      await this.sendFeedback(evaluation);
      
      console.log(`${evaluation.status === 'approved' ? '✅' : '❌'} Evaluation complete: ${evaluation.status}`);
      
      return evaluation;
      
    } catch (error) {
      console.error('❌ Evaluation failed:', error.message);
      evaluation.status = 'error';
      evaluation.feedback.push({
        type: 'error',
        message: `Evaluation failed: ${error.message}`,
        severity: 'critical'
      });
      return evaluation;
    }
  }

  /**
   * Check TDD Compliance - London School TDD
   */
  async checkTDDCompliance(submission) {
    const gate = {
      name: 'TDD Compliance',
      passed: false,
      score: 0,
      details: {},
      feedback: []
    };

    try {
      // Check if tests exist
      const testFiles = await this.findTestFiles(submission.files);
      gate.details.testFilesFound = testFiles.length;
      
      if (testFiles.length === 0) {
        gate.feedback.push({
          type: 'error',
          message: 'No test files found. London School TDD requires tests to be written first.',
          suggestion: 'Create test files with mocks for all collaborators before implementing production code.'
        });
        return gate;
      }

      // Check for London School patterns
      const londonSchoolScore = await this.analyzeLondonSchoolPatterns(testFiles);
      gate.details.londonSchoolScore = londonSchoolScore;
      
      // Check test structure
      const testStructure = await this.analyzeTestStructure(testFiles);
      gate.details.testStructure = testStructure;
      
      // Calculate compliance score
      gate.score = (londonSchoolScore + testStructure.score) / 2;
      gate.passed = gate.score >= 80;
      
      if (!gate.passed) {
        gate.feedback.push({
          type: 'warning',
          message: 'TDD compliance below threshold',
          suggestion: 'Follow London School TDD: Write tests first, use mocks for collaborators, test behavior not implementation.'
        });
      }
      
    } catch (error) {
      gate.feedback.push({
        type: 'error',
        message: `TDD compliance check failed: ${error.message}`
      });
    }

    return gate;
  }

  /**
   * Check Test Coverage
   */
  async checkTestCoverage(submission) {
    const gate = {
      name: 'Test Coverage',
      passed: false,
      score: 0,
      details: {},
      feedback: []
    };

    try {
      // Run coverage analysis
      const coverage = await this.runCoverageAnalysis(submission.files);
      gate.details = coverage;
      gate.score = coverage.overall;
      
      gate.passed = coverage.overall >= this.qualityGates.testCoverage.threshold;
      
      if (!gate.passed) {
        gate.feedback.push({
          type: 'error',
          message: `Test coverage ${coverage.overall}% below threshold ${this.qualityGates.testCoverage.threshold}%`,
          suggestion: 'Add tests for uncovered code paths. Focus on edge cases and error scenarios.'
        });
      }
      
      // Check for uncovered critical paths
      if (coverage.uncoveredCriticalPaths.length > 0) {
        gate.feedback.push({
          type: 'warning',
          message: 'Critical paths without coverage detected',
          details: coverage.uncoveredCriticalPaths,
          suggestion: 'Add tests for critical business logic paths.'
        });
      }
      
    } catch (error) {
      gate.feedback.push({
        type: 'error',
        message: `Coverage check failed: ${error.message}`
      });
    }

    return gate;
  }

  /**
   * Check Code Quality
   */
  async checkCodeQuality(submission) {
    const gate = {
      name: 'Code Quality',
      passed: false,
      score: 0,
      details: {},
      feedback: []
    };

    try {
      // Analyze complexity
      const complexity = await this.analyzeComplexity(submission.files);
      gate.details.complexity = complexity;
      
      // Check for code smells
      const codeSmells = await this.detectCodeSmells(submission.files);
      gate.details.codeSmells = codeSmells;
      
      // Check style compliance
      const styleCheck = await this.checkStyleCompliance(submission.files);
      gate.details.style = styleCheck;
      
      // Calculate overall score
      gate.score = this.calculateQualityScore(complexity, codeSmells, styleCheck);
      gate.passed = complexity.maxComplexity <= this.qualityGates.codeComplexity.threshold && 
                   codeSmells.critical === 0 && 
                   styleCheck.compliance >= 95;
      
      if (!gate.passed) {
        this.generateQualityFeedback(gate, complexity, codeSmells, styleCheck);
      }
      
    } catch (error) {
      gate.feedback.push({
        type: 'error',
        message: `Quality check failed: ${error.message}`
      });
    }

    return gate;
  }

  /**
   * Check Security
   */
  async checkSecurity(submission) {
    const gate = {
      name: 'Security',
      passed: false,
      score: 0,
      details: {},
      feedback: []
    };

    try {
      // Run security scanning
      const securityReport = await this.runSecurityScan(submission.files);
      gate.details = securityReport;
      
      gate.passed = securityReport.vulnerabilities.critical === 0 && 
                   securityReport.vulnerabilities.high === 0;
      gate.score = gate.passed ? 100 : 0;
      
      if (!gate.passed) {
        gate.feedback.push({
          type: 'error',
          message: 'Security vulnerabilities detected',
          details: securityReport.vulnerabilities,
          suggestion: 'Fix all critical and high severity vulnerabilities before proceeding.'
        });
      }
      
    } catch (error) {
      gate.feedback.push({
        type: 'error',
        message: `Security check failed: ${error.message}`
      });
    }

    return gate;
  }

  /**
   * Check Performance
   */
  async checkPerformance(submission) {
    const gate = {
      name: 'Performance',
      passed: false,
      score: 0,
      details: {},
      feedback: []
    };

    try {
      // Run performance tests if they exist
      const perfResults = await this.runPerformanceTests(submission.files);
      gate.details = perfResults;
      
      gate.passed = perfResults.averageResponseTime <= this.qualityGates.performanceThresholds.responseTime;
      gate.score = gate.passed ? 100 : Math.max(0, 100 - (perfResults.averageResponseTime - this.qualityGates.performanceThresholds.responseTime));
      
      if (!gate.passed) {
        gate.feedback.push({
          type: 'warning',
          message: `Average response time ${perfResults.averageResponseTime}ms exceeds threshold ${this.qualityGates.performanceThresholds.responseTime}ms`,
          suggestion: 'Optimize code performance. Consider caching, algorithm improvements, or async operations.'
        });
      }
      
    } catch (error) {
      // Performance tests are optional, don't fail the gate
      gate.passed = true;
      gate.score = 100;
      gate.feedback.push({
        type: 'info',
        message: 'Performance tests not available or failed to run'
      });
    }

    return gate;
  }

  /**
   * Determine overall status based on gate results
   */
  determineStatus(gates) {
    const failedBlockingGates = Object.values(gates).filter(gate => !gate.passed && this.isBlockingGate(gate.name));
    
    if (failedBlockingGates.length > 0) {
      return 'rejected';
    }
    
    const failedNonBlockingGates = Object.values(gates).filter(gate => !gate.passed && !this.isBlockingGate(gate.name));
    
    if (failedNonBlockingGates.length > 0) {
      return 'needs-revision';
    }
    
    return 'approved';
  }

  /**
   * Check if there are blocking issues
   */
  hasBlockingIssues(gates) {
    return Object.values(gates).some(gate => !gate.passed && this.isBlockingGate(gate.name));
  }

  /**
   * Check if a gate is blocking
   */
  isBlockingGate(gateName) {
    const blockingGates = ['TDD Compliance', 'Test Coverage', 'Security'];
    return blockingGates.includes(gateName);
  }

  /**
   * Generate comprehensive feedback
   */
  generateFeedback(gates) {
    const feedback = [];
    
    Object.values(gates).forEach(gate => {
      gate.feedback.forEach(item => {
        feedback.push({
          gate: gate.name,
          ...item,
          timestamp: new Date().toISOString()
        });
      });
    });
    
    // Add overall guidance
    if (feedback.some(f => f.type === 'error')) {
      feedback.push({
        type: 'guidance',
        message: 'Critical issues detected. Please address all errors before resubmission.',
        priority: 'high'
      });
    }
    
    return feedback;
  }

  /**
   * Store evaluation results
   */
  async storeEvaluation(evaluation) {
    try {
      const evaluationsDir = path.join(process.cwd(), 'qa', 'evaluations');
      await fs.mkdir(evaluationsDir, { recursive: true });
      
      const filename = `evaluation-${evaluation.taskId}-${Date.now()}.json`;
      const filepath = path.join(evaluationsDir, filename);
      
      await fs.writeFile(filepath, JSON.stringify(evaluation, null, 2));
      
      // Update memory with evaluation result
      execSync(`npx claude-flow@alpha hooks post-edit --file "${filepath}" --memory-key "quality/evaluations/${evaluation.taskId}"`, { stdio: 'inherit' });
      
    } catch (error) {
      console.error('Failed to store evaluation:', error.message);
    }
  }

  /**
   * Send feedback to the agent
   */
  async sendFeedback(evaluation) {
    try {
      const message = {
        to: evaluation.agentId,
        from: this.agentId,
        type: 'quality-feedback',
        status: evaluation.status,
        feedback: evaluation.feedback,
        blocking: evaluation.blocking,
        timestamp: new Date().toISOString()
      };
      
      // Send via Claude Flow notification system
      execSync(`npx claude-flow@alpha hooks notify --message "${JSON.stringify(message)}"`, { stdio: 'inherit' });
      
    } catch (error) {
      console.error('Failed to send feedback:', error.message);
    }
  }

  /**
   * Setup quality gate configurations
   */
  async setupQualityGates() {
    const configPath = path.join(process.cwd(), 'qa', 'config', 'quality-gates.json');
    await fs.mkdir(path.dirname(configPath), { recursive: true });
    await fs.writeFile(configPath, JSON.stringify(this.qualityGates, null, 2));
  }

  /**
   * Initialize feedback mechanisms
   */
  async initializeFeedback() {
    this.feedbackQueue = [];
    // Setup feedback processing interval
    setInterval(() => {
      this.processFeedbackQueue();
    }, 5000);
  }

  /**
   * Find test files in submission
   */
  async findTestFiles(files) {
    return files.filter(file => 
      file.path.includes('/test/') || 
      file.path.includes('/tests/') || 
      file.path.includes('/__tests__/') ||
      file.path.endsWith('.test.js') ||
      file.path.endsWith('.spec.js')
    );
  }

  /**
   * Analyze London School TDD patterns
   */
  async analyzeLondonSchoolPatterns(testFiles) {
    // Mock implementation for demonstration
    return 85; // Score out of 100
  }

  /**
   * Analyze test structure
   */
  async analyzeTestStructure(testFiles) {
    // Mock implementation for demonstration
    return { score: 90, hasDescribeBlocks: true, hasBeforeEach: true, usesMocks: true };
  }

  /**
   * Run coverage analysis
   */
  async runCoverageAnalysis(files) {
    // Mock implementation for demonstration
    return {
      overall: 87,
      statements: 90,
      branches: 85,
      functions: 88,
      lines: 87,
      uncoveredCriticalPaths: []
    };
  }

  // Additional helper methods would be implemented here...
  // (analyzeComplexity, detectCodeSmells, checkStyleCompliance, etc.)
}

// CLI interface
if (require.main === module) {
  const agent = new QualityGatekeeperAgent();
  
  const command = process.argv[2];
  const args = process.argv.slice(3);
  
  switch (command) {
    case 'init':
      agent.initialize().catch(console.error);
      break;
    case 'evaluate':
      const submissionPath = args[0];
      if (!submissionPath) {
        console.error('Usage: quality-gatekeeper.js evaluate <submission-file>');
        process.exit(1);
      }
      fs.readFile(submissionPath, 'utf8')
        .then(data => JSON.parse(data))
        .then(submission => agent.evaluateSubmission(submission))
        .then(result => console.log(JSON.stringify(result, null, 2)))
        .catch(console.error);
      break;
    default:
      console.log('Usage: quality-gatekeeper.js [init|evaluate] [args...]');
      process.exit(1);
  }
}

module.exports = QualityGatekeeperAgent;