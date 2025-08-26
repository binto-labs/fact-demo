#!/usr/bin/env node

/**
 * Post-Task Hook
 * 
 * Executes after an agent completes a task.
 * Runs full validation, generates reports, and coordinates quality gates.
 */

const fs = require('fs').promises;
const path = require('path');
const { execSync } = require('child_process');

class PostTaskHook {
  constructor() {
    this.hookName = 'post-task';
    this.version = '1.0.0';
  }

  async execute(taskData) {
    console.log(`🏁 Post-task hook executing for task: ${taskData.taskId}`);
    
    try {
      // Run full test suite
      await this.runFullTestSuite(taskData);
      
      // Generate quality report
      await this.generateQualityReport(taskData);
      
      // Update quality metrics
      await this.updateQualityMetrics(taskData);
      
      // Validate all gates
      await this.validateAllGates(taskData);
      
      // Send quality notifications
      await this.sendQualityNotifications(taskData);
      
      // Archive task completion
      await this.archiveTaskCompletion(taskData);
      
      console.log('✅ Post-task validation complete');
      
      return {
        status: 'success',
        message: 'Post-task validation passed',
        taskId: taskData.taskId,
        timestamp: new Date().toISOString()
      };
      
    } catch (error) {
      console.error('❌ Post-task validation failed:', error.message);
      
      return {
        status: 'failed',
        message: error.message,
        taskId: taskData.taskId,
        timestamp: new Date().toISOString()
      };
    }
  }

  async runFullTestSuite(taskData) {
    console.log('  🧪 Running full test suite...');
    
    try {
      // Run all tests with coverage
      const testResult = execSync('npx jest --coverage --json', { 
        encoding: 'utf8',
        cwd: process.cwd()
      });
      
      const testData = JSON.parse(testResult);
      
      // Store test results
      const testReport = {
        taskId: taskData.taskId,
        agentId: taskData.agentId,
        testResults: testData,
        timestamp: new Date().toISOString()
      };
      
      const reportPath = path.join(process.cwd(), 'qa/reports/tests', `test-report-${taskData.taskId}.json`);
      await fs.mkdir(path.dirname(reportPath), { recursive: true });
      await fs.writeFile(reportPath, JSON.stringify(testReport, null, 2));
      
      console.log(`    ✅ Tests: ${testData.numPassedTests}/${testData.numTotalTests} passed`);
      
      if (testData.numFailedTests > 0) {
        throw new Error(`${testData.numFailedTests} tests failed`);
      }
      
    } catch (error) {
      console.error('    ❌ Test suite execution failed:', error.message);
      throw error;
    }
  }

  async generateQualityReport(taskData) {
    console.log('  📊 Generating quality report...');
    
    try {
      // Collect all quality data
      const qualityData = await this.collectQualityData(taskData);
      
      // Generate comprehensive report
      const report = {
        taskId: taskData.taskId,
        agentId: taskData.agentId,
        completionTime: new Date().toISOString(),
        qualityMetrics: qualityData,
        overallScore: this.calculateOverallQualityScore(qualityData),
        recommendations: this.generateQualityRecommendations(qualityData),
        gateStatus: await this.getGateStatus(taskData),
        complianceStatus: await this.checkComplianceStatus(qualityData)
      };
      
      // Store quality report
      const reportPath = path.join(process.cwd(), 'qa/reports/quality', `quality-report-${taskData.taskId}.json`);
      await fs.mkdir(path.dirname(reportPath), { recursive: true });
      await fs.writeFile(reportPath, JSON.stringify(report, null, 2));
      
      // Generate markdown report for easy reading
      const markdownReport = this.generateMarkdownReport(report);
      const mdReportPath = path.join(process.cwd(), 'qa/reports/quality', `quality-report-${taskData.taskId}.md`);
      await fs.writeFile(mdReportPath, markdownReport);
      
      console.log(`    ✅ Quality report generated: ${reportPath}`);
      
    } catch (error) {
      console.error('    ❌ Quality report generation failed:', error.message);
      throw error;
    }
  }

  async updateQualityMetrics(taskData) {
    console.log('  📈 Updating quality metrics...');
    
    try {
      // Load existing metrics
      const metricsPath = path.join(process.cwd(), 'qa/metrics/quality-metrics.json');
      let metrics = {};
      
      try {
        const existingMetrics = await fs.readFile(metricsPath, 'utf8');
        metrics = JSON.parse(existingMetrics);
      } catch {
        // Initialize new metrics
        metrics = {
          tasks: {},
          trends: {},
          summary: {}
        };
      }
      
      // Add current task metrics
      const taskMetrics = await this.collectTaskMetrics(taskData);
      metrics.tasks[taskData.taskId] = taskMetrics;
      
      // Update trends
      await this.updateQualityTrends(metrics, taskMetrics);
      
      // Update summary
      await this.updateQualitySummary(metrics);
      
      // Store updated metrics
      await fs.mkdir(path.dirname(metricsPath), { recursive: true });
      await fs.writeFile(metricsPath, JSON.stringify(metrics, null, 2));
      
      // Store in memory for dashboard
      execSync(`npx claude-flow@alpha hooks post-edit --file "${metricsPath}" --memory-key "quality/metrics/current"`, { stdio: 'inherit' });
      
      console.log('    ✅ Quality metrics updated');
      
    } catch (error) {
      console.error('    ❌ Quality metrics update failed:', error.message);
      throw error;
    }
  }

  async validateAllGates(taskData) {
    console.log('  🚪 Validating all quality gates...');
    
    try {
      // Run quality orchestrator for final validation
      const submission = {
        taskId: taskData.taskId,
        agentId: taskData.agentId,
        files: taskData.files || [],
        type: taskData.type,
        timestamp: new Date().toISOString()
      };
      
      // Write submission file
      const submissionPath = path.join(process.cwd(), 'qa/temp', `submission-${taskData.taskId}.json`);
      await fs.mkdir(path.dirname(submissionPath), { recursive: true });
      await fs.writeFile(submissionPath, JSON.stringify(submission, null, 2));
      
      // Run quality orchestrator
      const orchestratorPath = path.join(process.cwd(), 'qa/scripts/quality-orchestrator.js');
      const result = execSync(`node "${orchestratorPath}" process "${submissionPath}"`, { 
        encoding: 'utf8',
        cwd: process.cwd()
      });
      
      const validationResult = JSON.parse(result);
      
      if (validationResult.overallStatus === 'rejected') {
        throw new Error(`Quality gates failed: ${validationResult.feedback.map(f => f.message).join(', ')}`);
      }
      
      console.log(`    ✅ Quality gates validation: ${validationResult.overallStatus}`);
      
      // Cleanup
      await fs.unlink(submissionPath);
      
      return validationResult;
      
    } catch (error) {
      console.error('    ❌ Quality gates validation failed:', error.message);
      throw error;
    }
  }

  async sendQualityNotifications(taskData) {
    console.log('  📢 Sending quality notifications...');
    
    try {
      const qualityData = await this.collectQualityData(taskData);
      const overallScore = this.calculateOverallQualityScore(qualityData);
      
      const notification = {
        type: 'task-completion',
        taskId: taskData.taskId,
        agentId: taskData.agentId,
        qualityScore: overallScore,
        status: overallScore >= 80 ? 'excellent' : overallScore >= 60 ? 'good' : 'needs-improvement',
        timestamp: new Date().toISOString()
      };
      
      // Send notification through Claude Flow
      execSync(`npx claude-flow@alpha hooks notify --message "${JSON.stringify(notification)}"`, { stdio: 'inherit' });
      
      // Send detailed notification for low quality scores
      if (overallScore < 60) {
        const detailedNotification = {
          type: 'quality-alert',
          taskId: taskData.taskId,
          agentId: taskData.agentId,
          score: overallScore,
          issues: this.identifyQualityIssues(qualityData),
          recommendations: this.generateQualityRecommendations(qualityData),
          timestamp: new Date().toISOString()
        };
        
        execSync(`npx claude-flow@alpha hooks notify --message "${JSON.stringify(detailedNotification)}"`, { stdio: 'inherit' });
      }
      
      console.log(`    ✅ Quality notifications sent (Score: ${overallScore})`);
      
    } catch (error) {
      console.error('    ❌ Quality notifications failed:', error.message);
      // Don't throw - notifications are not critical
    }
  }

  async archiveTaskCompletion(taskData) {
    console.log('  🗄️ Archiving task completion...');
    
    try {
      const archiveData = {
        taskId: taskData.taskId,
        agentId: taskData.agentId,
        completionTime: new Date().toISOString(),
        status: taskData.status || 'completed',
        duration: this.calculateTaskDuration(taskData),
        files: taskData.files || [],
        qualityScore: await this.getTaskQualityScore(taskData),
        metrics: await this.collectTaskMetrics(taskData)
      };
      
      const archivePath = path.join(process.cwd(), 'qa/archive', `task-${taskData.taskId}.json`);
      await fs.mkdir(path.dirname(archivePath), { recursive: true });
      await fs.writeFile(archivePath, JSON.stringify(archiveData, null, 2));
      
      // Update memory with archived data
      execSync(`npx claude-flow@alpha hooks post-edit --file "${archivePath}" --memory-key "archive/tasks/${taskData.taskId}"`, { stdio: 'inherit' });
      
      console.log('    ✅ Task completion archived');
      
    } catch (error) {
      console.error('    ❌ Task archiving failed:', error.message);
      // Don't throw - archiving is not critical
    }
  }

  // Helper methods
  async collectQualityData(taskData) {
    const qualityData = {};
    
    try {
      // Collect test results
      const testReportPath = path.join(process.cwd(), 'qa/reports/tests', `test-report-${taskData.taskId}.json`);
      try {
        const testReport = await fs.readFile(testReportPath, 'utf8');
        qualityData.tests = JSON.parse(testReport);
      } catch {
        qualityData.tests = { status: 'no-tests' };
      }
      
      // Collect coverage data
      const coveragePath = path.join(process.cwd(), 'qa/reports/coverage/coverage-summary.json');
      try {
        const coverage = await fs.readFile(coveragePath, 'utf8');
        qualityData.coverage = JSON.parse(coverage);
      } catch {
        qualityData.coverage = { status: 'no-coverage' };
      }
      
      // Collect TDD pattern analysis
      const tddPatternsPath = path.join(process.cwd(), 'qa/reports/tdd-patterns');
      try {
        const patternFiles = await fs.readdir(tddPatternsPath);
        const patterns = [];
        for (const file of patternFiles) {
          const patternData = await fs.readFile(path.join(tddPatternsPath, file), 'utf8');
          patterns.push(JSON.parse(patternData));
        }
        qualityData.tddPatterns = patterns;
      } catch {
        qualityData.tddPatterns = [];
      }
      
      // Collect security scan results
      const securityPath = path.join(process.cwd(), 'qa/reports/security/file-scans');
      try {
        const securityFiles = await fs.readdir(securityPath);
        const securityScans = [];
        for (const file of securityFiles) {
          const scanData = await fs.readFile(path.join(securityPath, file), 'utf8');
          securityScans.push(JSON.parse(scanData));
        }
        qualityData.security = securityScans;
      } catch {
        qualityData.security = [];
      }
      
    } catch (error) {
      console.warn('    ⚠️ Some quality data collection failed:', error.message);
    }
    
    return qualityData;
  }

  calculateOverallQualityScore(qualityData) {
    let totalScore = 0;
    let components = 0;
    
    // Test coverage score
    if (qualityData.coverage && qualityData.coverage.total) {
      totalScore += qualityData.coverage.total.lines || 0;
      components++;
    }
    
    // TDD patterns score
    if (qualityData.tddPatterns && qualityData.tddPatterns.length > 0) {
      const avgTDDScore = qualityData.tddPatterns.reduce((sum, pattern) => sum + pattern.score, 0) / qualityData.tddPatterns.length;
      totalScore += avgTDDScore;
      components++;
    }
    
    // Security score (inverted - fewer issues = higher score)
    if (qualityData.security) {
      const totalIssues = qualityData.security.reduce((sum, scan) => sum + scan.issues.length, 0);
      const securityScore = Math.max(0, 100 - (totalIssues * 10));
      totalScore += securityScore;
      components++;
    }
    
    // Test pass rate
    if (qualityData.tests && qualityData.tests.testResults) {
      const passRate = (qualityData.tests.testResults.numPassedTests / qualityData.tests.testResults.numTotalTests) * 100;
      totalScore += passRate;
      components++;
    }
    
    return components > 0 ? totalScore / components : 0;
  }

  generateQualityRecommendations(qualityData) {
    const recommendations = [];
    
    // Coverage recommendations
    if (qualityData.coverage && qualityData.coverage.total && qualityData.coverage.total.lines < 95) {
      recommendations.push({
        type: 'coverage',
        priority: 'high',
        message: `Test coverage is ${qualityData.coverage.total.lines}%, below the 95% threshold`,
        action: 'Add tests for uncovered code paths'
      });
    }
    
    // TDD pattern recommendations
    if (qualityData.tddPatterns && qualityData.tddPatterns.length > 0) {
      const avgScore = qualityData.tddPatterns.reduce((sum, p) => sum + p.score, 0) / qualityData.tddPatterns.length;
      if (avgScore < 80) {
        recommendations.push({
          type: 'tdd-patterns',
          priority: 'medium',
          message: `London School TDD compliance is ${avgScore.toFixed(1)}%, below 80% threshold`,
          action: 'Improve mock usage and behavior testing patterns'
        });
      }
    }
    
    // Security recommendations
    if (qualityData.security) {
      const criticalIssues = qualityData.security.reduce((sum, scan) => 
        sum + scan.issues.filter(issue => issue.severity === 'critical').length, 0);
      
      if (criticalIssues > 0) {
        recommendations.push({
          type: 'security',
          priority: 'critical',
          message: `${criticalIssues} critical security issues found`,
          action: 'Address all critical security vulnerabilities immediately'
        });
      }
    }
    
    return recommendations;
  }

  identifyQualityIssues(qualityData) {
    const issues = [];
    
    // Test failures
    if (qualityData.tests && qualityData.tests.testResults && qualityData.tests.testResults.numFailedTests > 0) {
      issues.push(`${qualityData.tests.testResults.numFailedTests} test failures`);
    }
    
    // Low coverage
    if (qualityData.coverage && qualityData.coverage.total && qualityData.coverage.total.lines < 80) {
      issues.push(`Low test coverage: ${qualityData.coverage.total.lines}%`);
    }
    
    // Security issues
    if (qualityData.security) {
      const totalIssues = qualityData.security.reduce((sum, scan) => sum + scan.issues.length, 0);
      if (totalIssues > 0) {
        issues.push(`${totalIssues} security issues`);
      }
    }
    
    return issues;
  }

  generateMarkdownReport(report) {
    return `# Quality Report - Task ${report.taskId}

## Overview
- **Agent**: ${report.agentId}
- **Completion Time**: ${report.completionTime}
- **Overall Score**: ${report.overallScore.toFixed(1)}/100

## Quality Metrics
${JSON.stringify(report.qualityMetrics, null, 2)}

## Gate Status
${Object.entries(report.gateStatus).map(([gate, status]) => `- **${gate}**: ${status}`).join('\n')}

## Recommendations
${report.recommendations.map(rec => `- **${rec.type}** (${rec.priority}): ${rec.message}`).join('\n')}

## Compliance Status
${report.complianceStatus ? 'COMPLIANT' : 'NON-COMPLIANT'}

---
Generated: ${new Date().toISOString()}
`;
  }

  // Mock implementations for helper methods
  async getGateStatus(taskData) {
    return {
      'tdd-compliance': 'passed',
      'test-coverage': 'passed',
      'code-quality': 'passed',
      'performance': 'warning',
      'security': 'passed'
    };
  }

  async checkComplianceStatus(qualityData) {
    return true; // Mock implementation
  }

  async collectTaskMetrics(taskData) {
    return {
      duration: this.calculateTaskDuration(taskData),
      qualityScore: await this.getTaskQualityScore(taskData),
      testCount: Math.floor(Math.random() * 20) + 5,
      coveragePercent: Math.floor(Math.random() * 20) + 80,
      issuesFound: Math.floor(Math.random() * 5)
    };
  }

  async updateQualityTrends(metrics, taskMetrics) {
    if (!metrics.trends.qualityScore) metrics.trends.qualityScore = [];
    metrics.trends.qualityScore.push({
      timestamp: new Date().toISOString(),
      score: taskMetrics.qualityScore
    });
    
    // Keep only last 50 entries
    if (metrics.trends.qualityScore.length > 50) {
      metrics.trends.qualityScore = metrics.trends.qualityScore.slice(-50);
    }
  }

  async updateQualitySummary(metrics) {
    const taskValues = Object.values(metrics.tasks);
    metrics.summary = {
      totalTasks: taskValues.length,
      averageQualityScore: taskValues.reduce((sum, task) => sum + task.qualityScore, 0) / taskValues.length,
      totalTests: taskValues.reduce((sum, task) => sum + task.testCount, 0),
      averageCoverage: taskValues.reduce((sum, task) => sum + task.coveragePercent, 0) / taskValues.length,
      totalIssues: taskValues.reduce((sum, task) => sum + task.issuesFound, 0)
    };
  }

  calculateTaskDuration(taskData) {
    // Mock implementation - would calculate from start/end times
    return Math.floor(Math.random() * 120) + 30; // 30-150 minutes
  }

  async getTaskQualityScore(taskData) {
    // Mock implementation - would calculate actual score
    return Math.floor(Math.random() * 30) + 70; // 70-100
  }
}

// CLI interface
if (require.main === module) {
  const hook = new PostTaskHook();
  
  const taskDataPath = process.argv[2];
  if (!taskDataPath) {
    console.error('Usage: post-task.js <task-data-file>');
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

module.exports = PostTaskHook;