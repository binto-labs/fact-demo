#!/usr/bin/env node

/**
 * Quality Orchestrator Script
 * 
 * Coordinates all quality assurance agents and enforces quality gates.
 * Implements the complete quality workflow for FACT demo development.
 */

const fs = require('fs').promises;
const path = require('path');
const { execSync } = require('child_process');
const yaml = require('js-yaml');

class QualityOrchestrator {
  constructor() {
    this.version = '1.0.0';
    this.agents = {
      'quality-gatekeeper': null,
      'test-runner': null,
      'performance-monitor': null,
      'security-auditor': null
    };
    this.qualityGates = null;
    this.activeSubmissions = new Map();
  }

  /**
   * Initialize Quality Orchestrator
   */
  async initialize() {
    console.log(`🎼 Quality Orchestrator ${this.version} initializing...`);
    
    try {
      // Load quality gates configuration
      await this.loadQualityGatesConfig();
      
      // Initialize all QA agents
      await this.initializeQualityAgents();
      
      // Setup coordination hooks
      await this.setupCoordinationHooks();
      
      console.log('✅ Quality Orchestrator ready');
      
    } catch (error) {
      console.error('❌ Failed to initialize Quality Orchestrator:', error.message);
      throw error;
    }
  }

  /**
   * Load quality gates configuration
   */
  async loadQualityGatesConfig() {
    try {
      const configPath = path.join(process.cwd(), 'qa/config/quality-gates.yaml');
      const configContent = await fs.readFile(configPath, 'utf8');
      this.qualityGates = yaml.load(configContent);
      console.log('📋 Quality gates configuration loaded');
    } catch (error) {
      console.error('Failed to load quality gates config:', error.message);
      throw error;
    }
  }

  /**
   * Initialize all quality agents
   */
  async initializeQualityAgents() {
    console.log('🤖 Initializing quality assurance agents...');
    
    const agentPaths = {
      'quality-gatekeeper': path.join(process.cwd(), 'qa/agents/quality-gatekeeper.js'),
      'test-runner': path.join(process.cwd(), 'qa/agents/test-runner.js'),
      'performance-monitor': path.join(process.cwd(), 'qa/agents/performance-monitor.js'),
      'security-auditor': path.join(process.cwd(), 'qa/agents/security-auditor.js')
    };

    for (const [agentName, agentPath] of Object.entries(agentPaths)) {
      try {
        console.log(`  Initializing ${agentName}...`);
        execSync(`node "${agentPath}" init`, { stdio: 'inherit' });
        this.agents[agentName] = agentPath;
        console.log(`  ✅ ${agentName} ready`);
      } catch (error) {
        console.error(`  ❌ Failed to initialize ${agentName}:`, error.message);
      }
    }
  }

  /**
   * Setup coordination hooks
   */
  async setupCoordinationHooks() {
    // Register pre-task hook
    execSync(`npx claude-flow@alpha hooks register-hook pre-task "${path.join(process.cwd(), 'qa/scripts/hooks/pre-task.js')}"`, { stdio: 'inherit' });
    
    // Register post-edit hook
    execSync(`npx claude-flow@alpha hooks register-hook post-edit "${path.join(process.cwd(), 'qa/scripts/hooks/post-edit.js')}"`, { stdio: 'inherit' });
    
    // Register post-task hook
    execSync(`npx claude-flow@alpha hooks register-hook post-task "${path.join(process.cwd(), 'qa/scripts/hooks/post-task.js')}"`, { stdio: 'inherit' });
  }

  /**
   * Process code submission through quality gates
   */
  async processSubmission(submission) {
    console.log(`🔍 Processing submission: ${submission.taskId}`);
    
    const submissionResult = {
      submissionId: submission.taskId,
      timestamp: new Date().toISOString(),
      status: 'processing',
      gateResults: {},
      overallStatus: 'pending',
      feedback: [],
      blocking: false
    };

    try {
      // Store submission for tracking
      this.activeSubmissions.set(submission.taskId, submissionResult);
      
      // Process through each quality gate
      for (const [gateName, gateConfig] of Object.entries(this.qualityGates.gates)) {
        console.log(`  🚪 Processing gate: ${gateName}`);
        
        const gateResult = await this.processQualityGate(gateName, gateConfig, submission);
        submissionResult.gateResults[gateName] = gateResult;
        
        // Check if gate blocks further processing
        if (gateConfig.blocking && !gateResult.passed) {
          submissionResult.blocking = true;
          submissionResult.overallStatus = 'rejected';
          
          console.log(`  ❌ Submission blocked by gate: ${gateName}`);
          break;
        }
      }
      
      // Determine overall status if not already blocked
      if (!submissionResult.blocking) {
        submissionResult.overallStatus = this.determineOverallStatus(submissionResult.gateResults);
      }
      
      // Generate consolidated feedback
      submissionResult.feedback = this.generateConsolidatedFeedback(submissionResult.gateResults);
      
      // Store final results
      await this.storeSubmissionResults(submissionResult);
      
      // Send feedback to original agent
      await this.sendFeedbackToAgent(submission.agentId, submissionResult);
      
      // Update quality metrics
      await this.updateQualityMetrics(submissionResult);
      
      console.log(`${submissionResult.overallStatus === 'approved' ? '✅' : '❌'} Submission processed: ${submissionResult.overallStatus}`);
      
      return submissionResult;
      
    } catch (error) {
      submissionResult.status = 'error';
      submissionResult.overallStatus = 'error';
      submissionResult.feedback.push({
        type: 'error',
        message: `Processing failed: ${error.message}`,
        timestamp: new Date().toISOString()
      });
      
      console.error('❌ Submission processing failed:', error.message);
      return submissionResult;
    } finally {
      // Cleanup
      this.activeSubmissions.delete(submission.taskId);
    }
  }

  /**
   * Process individual quality gate
   */
  async processQualityGate(gateName, gateConfig, submission) {
    const gateResult = {
      gate: gateName,
      enforcer: gateConfig.enforced_by,
      blocking: gateConfig.blocking,
      passed: false,
      score: 0,
      details: {},
      feedback: [],
      timestamp: new Date().toISOString()
    };

    try {
      switch (gateName) {
        case 'tdd_compliance':
          gateResult.details = await this.runQualityGatekeeper(submission, 'tdd');
          break;
          
        case 'test_coverage':
          gateResult.details = await this.runTestRunner(submission);
          break;
          
        case 'code_quality':
          gateResult.details = await this.runQualityGatekeeper(submission, 'quality');
          break;
          
        case 'performance':
          gateResult.details = await this.runPerformanceMonitor(submission);
          break;
          
        case 'security':
          gateResult.details = await this.runSecurityAuditor(submission);
          break;
          
        default:
          gateResult.details = { message: `Unknown gate: ${gateName}` };
      }
      
      // Evaluate gate result
      gateResult.passed = this.evaluateGateResult(gateName, gateConfig, gateResult.details);
      gateResult.score = this.calculateGateScore(gateName, gateResult.details);
      gateResult.feedback = this.generateGateFeedback(gateName, gateConfig, gateResult.details);
      
    } catch (error) {
      gateResult.details = { error: error.message };
      gateResult.feedback.push({
        type: 'error',
        message: `Gate processing failed: ${error.message}`
      });
    }

    return gateResult;
  }

  /**
   * Run Quality Gatekeeper Agent
   */
  async runQualityGatekeeper(submission, type) {
    const agentPath = this.agents['quality-gatekeeper'];
    const submissionFile = await this.writeTemporarySubmission(submission);
    
    try {
      const result = execSync(`node "${agentPath}" evaluate "${submissionFile}"`, { 
        encoding: 'utf8',
        cwd: process.cwd()
      });
      
      return JSON.parse(result);
    } finally {
      // Cleanup temporary file
      await fs.unlink(submissionFile);
    }
  }

  /**
   * Run Test Runner Agent
   */
  async runTestRunner(submission) {
    const agentPath = this.agents['test-runner'];
    
    const result = execSync(`node "${agentPath}" run`, { 
      encoding: 'utf8',
      cwd: process.cwd()
    });
    
    return JSON.parse(result);
  }

  /**
   * Run Performance Monitor Agent
   */
  async runPerformanceMonitor(submission) {
    const agentPath = this.agents['performance-monitor'];
    
    const result = execSync(`node "${agentPath}" analyze`, { 
      encoding: 'utf8',
      cwd: process.cwd()
    });
    
    return JSON.parse(result);
  }

  /**
   * Run Security Auditor Agent
   */
  async runSecurityAuditor(submission) {
    const agentPath = this.agents['security-auditor'];
    
    const result = execSync(`node "${agentPath}" audit`, { 
      encoding: 'utf8',
      cwd: process.cwd()
    });
    
    return JSON.parse(result);
  }

  /**
   * Evaluate gate result against configuration
   */
  evaluateGateResult(gateName, gateConfig, details) {
    if (details.error) return false;
    
    switch (gateName) {
      case 'tdd_compliance':
        return details.gates?.tddCompliance?.passed || false;
        
      case 'test_coverage':
        const coverage = details.results?.coverage;
        return coverage && coverage.summary?.lines >= gateConfig.criteria.line_coverage;
        
      case 'code_quality':
        return details.gates?.codeQuality?.passed || false;
        
      case 'performance':
        return details.status === 'passed';
        
      case 'security':
        const criticalVulns = details.results?.staticAnalysis?.summary?.criticalCount || 0;
        return criticalVulns === 0;
        
      default:
        return false;
    }
  }

  /**
   * Calculate gate score
   */
  calculateGateScore(gateName, details) {
    if (details.error) return 0;
    
    switch (gateName) {
      case 'tdd_compliance':
        return details.gates?.tddCompliance?.score || 0;
        
      case 'test_coverage':
        return details.results?.coverage?.summary?.lines || 0;
        
      case 'code_quality':
        return details.gates?.codeQuality?.score || 0;
        
      case 'performance':
        return details.performanceScore || 0;
        
      case 'security':
        return details.riskAssessment?.riskScore ? Math.max(0, 100 - details.riskAssessment.riskScore) : 0;
        
      default:
        return 0;
    }
  }

  /**
   * Generate gate-specific feedback
   */
  generateGateFeedback(gateName, gateConfig, details) {
    const feedback = [];
    
    if (details.error) {
      feedback.push({
        type: 'error',
        message: `Gate evaluation failed: ${details.error}`
      });
      return feedback;
    }
    
    // Extract feedback from details based on gate type
    if (details.feedback) {
      feedback.push(...details.feedback);
    }
    
    if (details.gates) {
      Object.values(details.gates).forEach(gate => {
        if (gate.feedback) {
          feedback.push(...gate.feedback);
        }
      });
    }
    
    return feedback;
  }

  /**
   * Determine overall submission status
   */
  determineOverallStatus(gateResults) {
    const blockingGates = Object.values(gateResults).filter(gate => gate.blocking);
    const failedBlockingGates = blockingGates.filter(gate => !gate.passed);
    
    if (failedBlockingGates.length > 0) {
      return 'rejected';
    }
    
    const failedNonBlockingGates = Object.values(gateResults).filter(gate => !gate.blocking && !gate.passed);
    
    if (failedNonBlockingGates.length > 0) {
      return 'needs-revision';
    }
    
    return 'approved';
  }

  /**
   * Generate consolidated feedback
   */
  generateConsolidatedFeedback(gateResults) {
    const feedback = [];
    
    // Collect all feedback from gates
    Object.values(gateResults).forEach(gate => {
      gate.feedback.forEach(item => {
        feedback.push({
          ...item,
          gate: gate.gate,
          blocking: gate.blocking
        });
      });
    });
    
    // Sort by priority (blocking issues first)
    feedback.sort((a, b) => {
      if (a.blocking && !b.blocking) return -1;
      if (!a.blocking && b.blocking) return 1;
      
      const priorityOrder = { 'critical': 0, 'error': 1, 'warning': 2, 'info': 3 };
      return (priorityOrder[a.type] || 4) - (priorityOrder[b.type] || 4);
    });
    
    return feedback;
  }

  /**
   * Store submission results
   */
  async storeSubmissionResults(submissionResult) {
    const resultsPath = path.join(process.cwd(), 'qa/reports/submissions', `submission-${submissionResult.submissionId}-${Date.now()}.json`);
    await fs.mkdir(path.dirname(resultsPath), { recursive: true });
    await fs.writeFile(resultsPath, JSON.stringify(submissionResult, null, 2));
    
    // Store in memory
    execSync(`npx claude-flow@alpha hooks post-edit --file "${resultsPath}" --memory-key "quality/submissions/${submissionResult.submissionId}"`, { stdio: 'inherit' });
  }

  /**
   * Send feedback to original agent
   */
  async sendFeedbackToAgent(agentId, submissionResult) {
    const feedbackMessage = {
      to: agentId,
      from: 'quality-orchestrator',
      type: 'quality-feedback',
      status: submissionResult.overallStatus,
      feedback: submissionResult.feedback.slice(0, 10), // Limit feedback to prevent overflow
      blocking: submissionResult.blocking,
      timestamp: submissionResult.timestamp
    };
    
    execSync(`npx claude-flow@alpha hooks notify --message "${JSON.stringify(feedbackMessage)}"`, { stdio: 'inherit' });
  }

  /**
   * Update quality metrics
   */
  async updateQualityMetrics(submissionResult) {
    const metrics = {
      timestamp: submissionResult.timestamp,
      status: submissionResult.overallStatus,
      gateResults: Object.fromEntries(
        Object.entries(submissionResult.gateResults).map(([gate, result]) => [
          gate, 
          { passed: result.passed, score: result.score, blocking: result.blocking }
        ])
      )
    };
    
    const metricsPath = path.join(process.cwd(), 'qa/reports/metrics', `metrics-${Date.now()}.json`);
    await fs.mkdir(path.dirname(metricsPath), { recursive: true });
    await fs.writeFile(metricsPath, JSON.stringify(metrics, null, 2));
    
    // Store in memory for dashboard
    execSync(`npx claude-flow@alpha hooks post-edit --file "${metricsPath}" --memory-key "quality/metrics/latest"`, { stdio: 'inherit' });
  }

  /**
   * Write temporary submission file for agents
   */
  async writeTemporarySubmission(submission) {
    const tempDir = path.join(process.cwd(), 'qa/temp');
    await fs.mkdir(tempDir, { recursive: true });
    
    const tempFile = path.join(tempDir, `submission-${Date.now()}.json`);
    await fs.writeFile(tempFile, JSON.stringify(submission, null, 2));
    
    return tempFile;
  }

  /**
   * Generate quality dashboard
   */
  async generateQualityDashboard() {
    console.log('📊 Generating quality dashboard...');
    
    try {
      const metricsDir = path.join(process.cwd(), 'qa/reports/metrics');
      const files = await fs.readdir(metricsDir);
      const recentMetrics = [];
      
      // Read recent metrics files
      for (const file of files.slice(-20)) { // Last 20 metrics
        const content = await fs.readFile(path.join(metricsDir, file), 'utf8');
        recentMetrics.push(JSON.parse(content));
      }
      
      // Generate dashboard HTML
      const dashboard = this.createDashboardHTML(recentMetrics);
      const dashboardPath = path.join(process.cwd(), 'qa/reports/dashboard.html');
      await fs.writeFile(dashboardPath, dashboard);
      
      console.log(`✅ Quality dashboard generated: ${dashboardPath}`);
      
    } catch (error) {
      console.error('❌ Failed to generate dashboard:', error.message);
    }
  }

  /**
   * Create dashboard HTML
   */
  createDashboardHTML(metrics) {
    const passRate = metrics.filter(m => m.status === 'approved').length / metrics.length * 100;
    
    return `
<!DOCTYPE html>
<html>
<head>
    <title>FACT Quality Dashboard</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 20px; }
        .metric { display: inline-block; margin: 10px; padding: 20px; border: 1px solid #ddd; border-radius: 5px; }
        .passed { background-color: #d4edda; }
        .failed { background-color: #f8d7da; }
        .warning { background-color: #fff3cd; }
    </style>
</head>
<body>
    <h1>FACT Quality Dashboard</h1>
    <div class="metric ${passRate >= 80 ? 'passed' : passRate >= 60 ? 'warning' : 'failed'}">
        <h3>Overall Pass Rate</h3>
        <p>${passRate.toFixed(1)}%</p>
    </div>
    <div class="metric">
        <h3>Total Submissions</h3>
        <p>${metrics.length}</p>
    </div>
    <div class="metric passed">
        <h3>Approved</h3>
        <p>${metrics.filter(m => m.status === 'approved').length}</p>
    </div>
    <div class="metric failed">
        <h3>Rejected</h3>
        <p>${metrics.filter(m => m.status === 'rejected').length}</p>
    </div>
    <div class="metric warning">
        <h3>Needs Revision</h3>
        <p>${metrics.filter(m => m.status === 'needs-revision').length}</p>
    </div>
    <p>Last updated: ${new Date().toISOString()}</p>
</body>
</html>
    `;
  }
}

// CLI interface
if (require.main === module) {
  const orchestrator = new QualityOrchestrator();
  
  const command = process.argv[2];
  const args = process.argv.slice(3);
  
  switch (command) {
    case 'init':
      orchestrator.initialize().catch(console.error);
      break;
      
    case 'process':
      const submissionPath = args[0];
      if (!submissionPath) {
        console.error('Usage: quality-orchestrator.js process <submission-file>');
        process.exit(1);
      }
      orchestrator.initialize()
        .then(() => fs.readFile(submissionPath, 'utf8'))
        .then(data => JSON.parse(data))
        .then(submission => orchestrator.processSubmission(submission))
        .then(result => console.log(JSON.stringify(result, null, 2)))
        .catch(console.error);
      break;
      
    case 'dashboard':
      orchestrator.generateQualityDashboard().catch(console.error);
      break;
      
    default:
      console.log('Usage: quality-orchestrator.js [init|process|dashboard] [args...]');
      process.exit(1);
  }
}

module.exports = QualityOrchestrator;