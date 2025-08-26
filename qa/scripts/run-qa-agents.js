#!/usr/bin/env node

/**
 * QA Agents Runner Script
 * 
 * Orchestrates the execution of all quality assurance agents
 * for the FACT demo swarm implementation.
 */

const fs = require('fs').promises;
const path = require('path');
const { execSync, spawn } = require('child_process');

class QAAgentsRunner {
  constructor() {
    this.version = '1.0.0';
    this.agents = [
      'quality-gatekeeper',
      'test-runner',
      'performance-monitor',
      'security-auditor'
    ];
    this.runningAgents = new Map();
  }

  async initializeAll() {
    console.log(`🚀 Initializing all QA agents...`);
    
    for (const agent of this.agents) {
      try {
        console.log(`  Initializing ${agent}...`);
        const agentPath = path.join(process.cwd(), 'qa/agents', `${agent}.js`);
        execSync(`node "${agentPath}" init`, { stdio: 'inherit' });
        console.log(`  ✅ ${agent} initialized`);
      } catch (error) {
        console.error(`  ❌ Failed to initialize ${agent}:`, error.message);
      }
    }
  }

  async runQualityAssessment(targetFiles = null) {
    console.log('🔍 Running comprehensive quality assessment...');
    
    const assessment = {
      id: `qa-assessment-${Date.now()}`,
      timestamp: new Date().toISOString(),
      targetFiles: targetFiles || 'all',
      results: {}
    };

    try {
      // Run all QA agents in parallel
      const agentPromises = this.agents.map(agent => this.runAgent(agent, targetFiles));
      const results = await Promise.allSettled(agentPromises);
      
      // Process results
      results.forEach((result, index) => {
        const agentName = this.agents[index];
        if (result.status === 'fulfilled') {
          assessment.results[agentName] = result.value;
        } else {
          assessment.results[agentName] = {
            status: 'failed',
            error: result.reason.message
          };
        }
      });
      
      // Generate consolidated report
      assessment.summary = this.generateAssessmentSummary(assessment.results);
      
      // Store assessment results
      await this.storeAssessment(assessment);
      
      // Generate dashboard update
      await this.updateDashboard(assessment);
      
      console.log(`✅ Quality assessment complete: ${assessment.summary.overallStatus}`);
      
      return assessment;
      
    } catch (error) {
      console.error('❌ Quality assessment failed:', error.message);
      assessment.status = 'failed';
      assessment.error = error.message;
      return assessment;
    }
  }

  async runAgent(agentName, targetFiles) {
    console.log(`  🤖 Running ${agentName}...`);
    
    const agentPath = path.join(process.cwd(), 'qa/agents', `${agentName}.js`);
    
    try {
      let command;
      switch (agentName) {
        case 'quality-gatekeeper':
          // Create temporary submission for evaluation
          const submission = {
            taskId: `assessment-${Date.now()}`,
            agentId: 'qa-runner',
            files: targetFiles || [],
            timestamp: new Date().toISOString()
          };
          const submissionPath = await this.writeTemporarySubmission(submission);
          command = `node "${agentPath}" evaluate "${submissionPath}"`;
          break;
          
        case 'test-runner':
          command = `node "${agentPath}" run`;
          break;
          
        case 'performance-monitor':
          command = `node "${agentPath}" analyze`;
          break;
          
        case 'security-auditor':
          const auditArgs = targetFiles ? targetFiles.join(' ') : '';
          command = `node "${agentPath}" audit ${auditArgs}`;
          break;
          
        default:
          throw new Error(`Unknown agent: ${agentName}`);
      }
      
      const result = execSync(command, { 
        encoding: 'utf8',
        cwd: process.cwd(),
        timeout: 300000 // 5 minutes timeout
      });
      
      const parsedResult = JSON.parse(result);
      console.log(`    ✅ ${agentName} completed successfully`);
      
      return parsedResult;
      
    } catch (error) {
      console.error(`    ❌ ${agentName} failed:`, error.message);
      return {
        agent: agentName,
        status: 'failed',
        error: error.message,
        timestamp: new Date().toISOString()
      };
    }
  }

  async startContinuousMonitoring() {
    console.log('👁️  Starting continuous quality monitoring...');
    
    // Start file watcher
    const chokidar = require('chokidar');
    
    const watcher = chokidar.watch(['src/**/*.js', 'tests/**/*.js'], {
      ignored: /(^|[\/\\])\../, // ignore dotfiles
      persistent: true
    });

    watcher
      .on('change', async (filePath) => {
        console.log(`📝 File changed: ${filePath}`);
        await this.runQualityAssessment([filePath]);
      })
      .on('add', async (filePath) => {
        console.log(`➕ File added: ${filePath}`);
        await this.runQualityAssessment([filePath]);
      });
    
    // Start periodic full assessments
    setInterval(async () => {
      console.log('⏰ Running scheduled quality assessment...');
      await this.runQualityAssessment();
    }, 30 * 60 * 1000); // Every 30 minutes
    
    console.log('✅ Continuous monitoring started');
  }

  async generateComplianceReport() {
    console.log('📋 Generating compliance report...');
    
    try {
      // Collect all recent assessment data
      const assessmentsDir = path.join(process.cwd(), 'qa/reports/assessments');
      const files = await fs.readdir(assessmentsDir);
      const recentAssessments = [];
      
      // Get last 10 assessments
      const sortedFiles = files.sort().slice(-10);
      for (const file of sortedFiles) {
        const content = await fs.readFile(path.join(assessmentsDir, file), 'utf8');
        recentAssessments.push(JSON.parse(content));
      }
      
      // Generate compliance report
      const report = {
        reportDate: new Date().toISOString(),
        period: {
          from: recentAssessments[0]?.timestamp || new Date().toISOString(),
          to: new Date().toISOString()
        },
        summary: this.generateComplianceSummary(recentAssessments),
        trends: this.analyzeQualityTrends(recentAssessments),
        recommendations: this.generateComplianceRecommendations(recentAssessments),
        details: recentAssessments
      };
      
      // Store compliance report
      const reportPath = path.join(process.cwd(), 'qa/reports/compliance', `compliance-report-${Date.now()}.json`);
      await fs.mkdir(path.dirname(reportPath), { recursive: true });
      await fs.writeFile(reportPath, JSON.stringify(report, null, 2));
      
      // Generate HTML version
      const htmlReport = this.generateHTMLComplianceReport(report);
      const htmlPath = path.join(process.cwd(), 'qa/reports/compliance', `compliance-report-${Date.now()}.html`);
      await fs.writeFile(htmlPath, htmlReport);
      
      console.log(`✅ Compliance report generated: ${reportPath}`);
      
      return report;
      
    } catch (error) {
      console.error('❌ Compliance report generation failed:', error.message);
      throw error;
    }
  }

  generateAssessmentSummary(results) {
    const summary = {
      timestamp: new Date().toISOString(),
      agentsRun: Object.keys(results).length,
      successful: 0,
      failed: 0,
      overallStatus: 'unknown'
    };
    
    // Count successes and failures
    Object.values(results).forEach(result => {
      if (result.status === 'failed' || result.error) {
        summary.failed++;
      } else {
        summary.successful++;
      }
    });
    
    // Determine overall status
    if (summary.failed === 0) {
      summary.overallStatus = 'passed';
    } else if (summary.successful > summary.failed) {
      summary.overallStatus = 'warning';
    } else {
      summary.overallStatus = 'failed';
    }
    
    // Add specific metrics
    if (results['test-runner'] && results['test-runner'].summary) {
      summary.testCoverage = results['test-runner'].summary.coverage?.overall || 0;
    }
    
    if (results['security-auditor'] && results['security-auditor'].results) {
      summary.securityIssues = results['security-auditor'].results.staticAnalysis?.summary?.criticalCount || 0;
    }
    
    if (results['performance-monitor'] && results['performance-monitor'].performanceScore) {
      summary.performanceScore = results['performance-monitor'].performanceScore;
    }
    
    return summary;
  }

  async storeAssessment(assessment) {
    const assessmentPath = path.join(process.cwd(), 'qa/reports/assessments', `assessment-${Date.now()}.json`);
    await fs.mkdir(path.dirname(assessmentPath), { recursive: true });
    await fs.writeFile(assessmentPath, JSON.stringify(assessment, null, 2));
    
    // Store in memory
    execSync(`npx claude-flow@alpha hooks post-edit --file "${assessmentPath}" --memory-key "qa/assessments/latest"`, { stdio: 'inherit' });
  }

  async updateDashboard(assessment) {
    try {
      const orchestrator = require('./quality-orchestrator.js');
      const orchestratorInstance = new orchestrator();
      await orchestratorInstance.generateQualityDashboard();
    } catch (error) {
      console.warn('Dashboard update failed:', error.message);
    }
  }

  async writeTemporarySubmission(submission) {
    const tempDir = path.join(process.cwd(), 'qa/temp');
    await fs.mkdir(tempDir, { recursive: true });
    
    const tempFile = path.join(tempDir, `submission-${Date.now()}.json`);
    await fs.writeFile(tempFile, JSON.stringify(submission, null, 2));
    
    return tempFile;
  }

  generateComplianceSummary(assessments) {
    const totalAssessments = assessments.length;
    const passedAssessments = assessments.filter(a => a.summary?.overallStatus === 'passed').length;
    
    return {
      totalAssessments,
      passedAssessments,
      passRate: totalAssessments > 0 ? (passedAssessments / totalAssessments) * 100 : 0,
      averageTestCoverage: this.calculateAverageMetric(assessments, 'testCoverage'),
      averagePerformanceScore: this.calculateAverageMetric(assessments, 'performanceScore'),
      totalSecurityIssues: assessments.reduce((sum, a) => sum + (a.summary?.securityIssues || 0), 0)
    };
  }

  analyzeQualityTrends(assessments) {
    return {
      qualityTrend: this.calculateTrend(assessments.map(a => a.summary?.overallStatus === 'passed' ? 100 : 0)),
      coverageTrend: this.calculateTrend(assessments.map(a => a.summary?.testCoverage || 0)),
      performanceTrend: this.calculateTrend(assessments.map(a => a.summary?.performanceScore || 0))
    };
  }

  generateComplianceRecommendations(assessments) {
    const recommendations = [];
    
    const summary = this.generateComplianceSummary(assessments);
    
    if (summary.passRate < 80) {
      recommendations.push({
        priority: 'high',
        category: 'overall-quality',
        message: `Assessment pass rate is ${summary.passRate.toFixed(1)}%, below 80% threshold`,
        action: 'Review and improve quality processes'
      });
    }
    
    if (summary.averageTestCoverage < 95) {
      recommendations.push({
        priority: 'medium',
        category: 'test-coverage',
        message: `Average test coverage is ${summary.averageTestCoverage.toFixed(1)}%, below 95% target`,
        action: 'Add tests for uncovered code paths'
      });
    }
    
    if (summary.totalSecurityIssues > 0) {
      recommendations.push({
        priority: 'critical',
        category: 'security',
        message: `${summary.totalSecurityIssues} security issues found in recent assessments`,
        action: 'Address all security vulnerabilities immediately'
      });
    }
    
    return recommendations;
  }

  generateHTMLComplianceReport(report) {
    return `
<!DOCTYPE html>
<html>
<head>
    <title>FACT Quality Compliance Report</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 20px; }
        .summary { background: #f5f5f5; padding: 20px; border-radius: 5px; }
        .metric { display: inline-block; margin: 10px; padding: 15px; border: 1px solid #ddd; border-radius: 5px; }
        .passed { background-color: #d4edda; }
        .warning { background-color: #fff3cd; }
        .failed { background-color: #f8d7da; }
        .recommendations { margin-top: 20px; }
        .recommendation { margin: 10px 0; padding: 10px; border-left: 4px solid #007bff; background: #f8f9fa; }
        .critical { border-left-color: #dc3545; }
        .high { border-left-color: #fd7e14; }
        .medium { border-left-color: #ffc107; }
    </style>
</head>
<body>
    <h1>FACT Quality Compliance Report</h1>
    
    <div class="summary">
        <h2>Summary</h2>
        <div class="metric ${report.summary.passRate >= 80 ? 'passed' : 'warning'}">
            <h3>Pass Rate</h3>
            <p>${report.summary.passRate.toFixed(1)}%</p>
        </div>
        <div class="metric ${report.summary.averageTestCoverage >= 95 ? 'passed' : 'warning'}">
            <h3>Average Test Coverage</h3>
            <p>${report.summary.averageTestCoverage.toFixed(1)}%</p>
        </div>
        <div class="metric ${report.summary.totalSecurityIssues === 0 ? 'passed' : 'failed'}">
            <h3>Security Issues</h3>
            <p>${report.summary.totalSecurityIssues}</p>
        </div>
    </div>
    
    <div class="recommendations">
        <h2>Recommendations</h2>
        ${report.recommendations.map(rec => `
            <div class="recommendation ${rec.priority}">
                <strong>${rec.category}</strong> (${rec.priority}): ${rec.message}
                <br><em>Action: ${rec.action}</em>
            </div>
        `).join('')}
    </div>
    
    <p><small>Report generated: ${report.reportDate}</small></p>
</body>
</html>
    `;
  }

  calculateAverageMetric(assessments, metric) {
    const values = assessments.map(a => a.summary?.[metric] || 0).filter(v => v > 0);
    return values.length > 0 ? values.reduce((sum, val) => sum + val, 0) / values.length : 0;
  }

  calculateTrend(values) {
    if (values.length < 2) return 'insufficient-data';
    
    const recent = values.slice(-3).reduce((sum, val) => sum + val, 0) / Math.min(3, values.length);
    const previous = values.slice(-6, -3).reduce((sum, val) => sum + val, 0) / Math.min(3, values.length);
    
    if (recent > previous * 1.05) return 'improving';
    if (recent < previous * 0.95) return 'declining';
    return 'stable';
  }
}

// CLI interface
if (require.main === module) {
  const runner = new QAAgentsRunner();
  
  const command = process.argv[2];
  const args = process.argv.slice(3);
  
  switch (command) {
    case 'init':
      runner.initializeAll().catch(console.error);
      break;
      
    case 'assess':
      const targetFiles = args.length > 0 ? args : null;
      runner.runQualityAssessment(targetFiles)
        .then(result => console.log(JSON.stringify(result, null, 2)))
        .catch(console.error);
      break;
      
    case 'monitor':
      runner.startContinuousMonitoring().catch(console.error);
      break;
      
    case 'compliance':
      runner.generateComplianceReport()
        .then(result => console.log(JSON.stringify(result, null, 2)))
        .catch(console.error);
      break;
      
    default:
      console.log('Usage: run-qa-agents.js [init|assess|monitor|compliance] [files...]');
      process.exit(1);
  }
}

module.exports = QAAgentsRunner;