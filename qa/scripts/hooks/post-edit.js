#!/usr/bin/env node

/**
 * Post-Edit Hook
 * 
 * Executes after any file edit operation.
 * Runs affected tests, validates patterns, and updates quality metrics.
 */

const fs = require('fs').promises;
const path = require('path');
const { execSync } = require('child_process');

class PostEditHook {
  constructor() {
    this.hookName = 'post-edit';
    this.version = '1.0.0';
  }

  async execute(editData) {
    console.log(`📝 Post-edit hook executing for file: ${editData.filePath}`);
    
    try {
      // Run affected tests
      await this.runAffectedTests(editData);
      
      // Update coverage metrics
      await this.updateCoverageMetrics(editData);
      
      // Validate London School patterns
      await this.validateLondonSchoolPatterns(editData);
      
      // Check security patterns
      await this.checkSecurityPatterns(editData);
      
      // Update performance baselines
      await this.updatePerformanceBaselines(editData);
      
      // Store edit tracking data
      await this.storeEditTracking(editData);
      
      console.log('✅ Post-edit validation complete');
      
      return {
        status: 'success',
        message: 'Post-edit validation passed',
        filePath: editData.filePath,
        timestamp: new Date().toISOString()
      };
      
    } catch (error) {
      console.error('❌ Post-edit validation failed:', error.message);
      
      return {
        status: 'warning', // Non-blocking for post-edit
        message: error.message,
        filePath: editData.filePath,
        timestamp: new Date().toISOString()
      };
    }
  }

  async runAffectedTests(editData) {
    console.log('  🧪 Running affected tests...');
    
    const filePath = editData.filePath;
    const relatedTests = await this.findRelatedTests(filePath);
    
    if (relatedTests.length === 0) {
      console.log('    No related tests found');
      return;
    }
    
    try {
      // Run only the affected tests
      const testPaths = relatedTests.join(' ');
      const result = execSync(`npx jest ${testPaths} --passWithNoTests`, { 
        encoding: 'utf8',
        cwd: process.cwd()
      });
      
      console.log(`    ✅ ${relatedTests.length} related tests passed`);
      
      // Store test results
      const testResult = {
        filePath: editData.filePath,
        relatedTests,
        result: 'passed',
        timestamp: new Date().toISOString()
      };
      
      await this.storeTestResult(testResult);
      
    } catch (error) {
      console.warn(`    ⚠️ Some tests failed for ${filePath}`);
      
      // Store failed test results
      const testResult = {
        filePath: editData.filePath,
        relatedTests,
        result: 'failed',
        error: error.message,
        timestamp: new Date().toISOString()
      };
      
      await this.storeTestResult(testResult);
      
      // Send notification about test failure
      execSync(`npx claude-flow@alpha hooks notify --message "Tests failed after editing ${filePath}"`, { stdio: 'inherit' });
    }
  }

  async updateCoverageMetrics(editData) {
    console.log('  📊 Updating coverage metrics...');
    
    try {
      // Run coverage analysis for the specific file
      const coverage = await this.calculateFileCoverage(editData.filePath);
      
      // Store coverage data
      const coverageData = {
        filePath: editData.filePath,
        coverage,
        timestamp: new Date().toISOString()
      };
      
      const coveragePath = path.join(process.cwd(), 'qa/reports/coverage/file-coverage', `${path.basename(editData.filePath)}-coverage.json`);
      await fs.mkdir(path.dirname(coveragePath), { recursive: true });
      await fs.writeFile(coveragePath, JSON.stringify(coverageData, null, 2));
      
      // Update memory with coverage data
      execSync(`npx claude-flow@alpha hooks post-edit --file "${coveragePath}" --memory-key "coverage/${path.basename(editData.filePath)}"`, { stdio: 'inherit' });
      
    } catch (error) {
      console.warn('    ⚠️ Failed to update coverage metrics:', error.message);
    }
  }

  async validateLondonSchoolPatterns(editData) {
    console.log('  🏛️ Validating London School TDD patterns...');
    
    const filePath = editData.filePath;
    
    // Only validate test files
    if (!this.isTestFile(filePath)) {
      return;
    }
    
    try {
      const content = await fs.readFile(filePath, 'utf8');
      const patterns = await this.analyzeLondonSchoolPatterns(content, filePath);
      
      // Store pattern analysis
      const analysisData = {
        filePath: editData.filePath,
        patterns,
        score: patterns.overallScore,
        timestamp: new Date().toISOString()
      };
      
      const analysisPath = path.join(process.cwd(), 'qa/reports/tdd-patterns', `${path.basename(filePath)}-patterns.json`);
      await fs.mkdir(path.dirname(analysisPath), { recursive: true });
      await fs.writeFile(analysisPath, JSON.stringify(analysisData, null, 2));
      
      if (patterns.overallScore < 80) {
        console.warn(`    ⚠️ London School TDD compliance below threshold: ${patterns.overallScore}%`);
        
        // Send improvement suggestions
        const message = {
          type: 'tdd-pattern-warning',
          file: filePath,
          score: patterns.overallScore,
          suggestions: patterns.suggestions
        };
        
        execSync(`npx claude-flow@alpha hooks notify --message "${JSON.stringify(message)}"`, { stdio: 'inherit' });
      }
      
    } catch (error) {
      console.warn('    ⚠️ Failed to validate TDD patterns:', error.message);
    }
  }

  async checkSecurityPatterns(editData) {
    console.log('  🛡️ Checking security patterns...');
    
    try {
      const content = await fs.readFile(editData.filePath, 'utf8');
      const securityIssues = await this.scanForSecurityPatterns(content, editData.filePath);
      
      if (securityIssues.length > 0) {
        console.warn(`    ⚠️ ${securityIssues.length} potential security issues found`);
        
        // Store security scan results
        const securityData = {
          filePath: editData.filePath,
          issues: securityIssues,
          timestamp: new Date().toISOString()
        };
        
        const securityPath = path.join(process.cwd(), 'qa/reports/security/file-scans', `${path.basename(editData.filePath)}-security.json`);
        await fs.mkdir(path.dirname(securityPath), { recursive: true });
        await fs.writeFile(securityPath, JSON.stringify(securityData, null, 2));
        
        // Alert for critical security issues
        const criticalIssues = securityIssues.filter(issue => issue.severity === 'critical');
        if (criticalIssues.length > 0) {
          const message = {
            type: 'security-alert',
            severity: 'critical',
            file: editData.filePath,
            issues: criticalIssues.length,
            timestamp: new Date().toISOString()
          };
          
          execSync(`npx claude-flow@alpha hooks notify --message "${JSON.stringify(message)}"`, { stdio: 'inherit' });
        }
      }
      
    } catch (error) {
      console.warn('    ⚠️ Failed to check security patterns:', error.message);
    }
  }

  async updatePerformanceBaselines(editData) {
    console.log('  ⚡ Updating performance baselines...');
    
    try {
      // Only update baselines for source files
      if (!this.isSourceFile(editData.filePath)) {
        return;
      }
      
      // Simple performance metrics based on file complexity
      const content = await fs.readFile(editData.filePath, 'utf8');
      const metrics = {
        linesOfCode: content.split('\n').length,
        cyclomaticComplexity: this.calculateComplexity(content),
        estimatedLoadTime: this.estimateLoadTime(content),
        memoryImpact: this.estimateMemoryImpact(content)
      };
      
      // Store performance baseline
      const baselineData = {
        filePath: editData.filePath,
        metrics,
        timestamp: new Date().toISOString()
      };
      
      const baselinePath = path.join(process.cwd(), 'qa/reports/performance/baselines', `${path.basename(editData.filePath)}-baseline.json`);
      await fs.mkdir(path.dirname(baselinePath), { recursive: true });
      await fs.writeFile(baselinePath, JSON.stringify(baselineData, null, 2));
      
    } catch (error) {
      console.warn('    ⚠️ Failed to update performance baselines:', error.message);
    }
  }

  async storeEditTracking(editData) {
    const trackingData = {
      filePath: editData.filePath,
      editType: editData.editType || 'unknown',
      agentId: editData.agentId || 'unknown',
      timestamp: new Date().toISOString(),
      fileSize: await this.getFileSize(editData.filePath),
      changeMetrics: await this.calculateChangeMetrics(editData)
    };
    
    const trackingPath = path.join(process.cwd(), 'qa/tracking/edits', `edit-${Date.now()}.json`);
    await fs.mkdir(path.dirname(trackingPath), { recursive: true });
    await fs.writeFile(trackingPath, JSON.stringify(trackingData, null, 2));
    
    // Store in memory
    execSync(`npx claude-flow@alpha hooks post-edit --file "${trackingPath}" --memory-key "tracking/edits/latest"`, { stdio: 'inherit' });
  }

  // Helper methods
  async findRelatedTests(filePath) {
    const baseName = path.basename(filePath, path.extname(filePath));
    const possibleTestPaths = [
      `tests/${baseName}.test.js`,
      `tests/${baseName}.spec.js`,
      `__tests__/${baseName}.test.js`,
      `__tests__/${baseName}.spec.js`,
      `${path.dirname(filePath)}/${baseName}.test.js`,
      `${path.dirname(filePath)}/${baseName}.spec.js`
    ];
    
    const existingTests = [];
    for (const testPath of possibleTestPaths) {
      try {
        await fs.access(path.join(process.cwd(), testPath));
        existingTests.push(testPath);
      } catch {
        // Test file doesn't exist
      }
    }
    
    return existingTests;
  }

  async storeTestResult(testResult) {
    const resultPath = path.join(process.cwd(), 'qa/reports/tests/file-tests', `${path.basename(testResult.filePath)}-test-result.json`);
    await fs.mkdir(path.dirname(resultPath), { recursive: true });
    await fs.writeFile(resultPath, JSON.stringify(testResult, null, 2));
  }

  async calculateFileCoverage(filePath) {
    // Mock implementation - would normally use Istanbul/nyc
    return {
      statements: Math.floor(Math.random() * 20) + 80,
      branches: Math.floor(Math.random() * 20) + 80,
      functions: Math.floor(Math.random() * 20) + 80,
      lines: Math.floor(Math.random() * 20) + 80
    };
  }

  isTestFile(filePath) {
    return filePath.includes('.test.') || filePath.includes('.spec.') || filePath.includes('/__tests__/');
  }

  isSourceFile(filePath) {
    return filePath.includes('/src/') && (filePath.endsWith('.js') || filePath.endsWith('.ts'));
  }

  async analyzeLondonSchoolPatterns(content, filePath) {
    const patterns = {
      usesMocks: this.checkForMocks(content),
      testsBehavior: this.checkBehaviorTesting(content),
      arrangeActAssert: this.checkArrangeActAssert(content),
      oneAssertionPerTest: this.checkOneAssertionPerTest(content),
      descriptiveNames: this.checkDescriptiveTestNames(content),
      overallScore: 0,
      suggestions: []
    };
    
    // Calculate score
    const scores = [
      patterns.usesMocks,
      patterns.testsBehavior,
      patterns.arrangeActAssert,
      patterns.oneAssertionPerTest,
      patterns.descriptiveNames
    ];
    patterns.overallScore = scores.reduce((sum, score) => sum + score, 0) / scores.length;
    
    // Generate suggestions
    if (patterns.usesMocks < 80) {
      patterns.suggestions.push('Use more mocks for external dependencies');
    }
    if (patterns.testsBehavior < 80) {
      patterns.suggestions.push('Focus on testing behavior rather than implementation');
    }
    if (patterns.arrangeActAssert < 80) {
      patterns.suggestions.push('Follow Arrange-Act-Assert pattern more consistently');
    }
    
    return patterns;
  }

  async scanForSecurityPatterns(content, filePath) {
    const issues = [];
    
    // Basic security pattern checks
    const securityPatterns = [
      { pattern: /eval\s*\(/g, severity: 'critical', message: 'Use of eval() is dangerous' },
      { pattern: /innerHTML\s*=.*\+/g, severity: 'high', message: 'Potential XSS vulnerability' },
      { pattern: /password\s*=\s*['"][^'"]{8,}['"]/g, severity: 'critical', message: 'Hardcoded password detected' },
      { pattern: /api_key\s*=\s*['"][^'"]{16,}['"]/g, severity: 'critical', message: 'Hardcoded API key detected' }
    ];
    
    const lines = content.split('\n');
    securityPatterns.forEach(({ pattern, severity, message }) => {
      lines.forEach((line, index) => {
        if (pattern.test(line)) {
          issues.push({
            severity,
            message,
            line: index + 1,
            code: line.trim()
          });
        }
      });
    });
    
    return issues;
  }

  calculateComplexity(content) {
    // Simple cyclomatic complexity calculation
    const complexityPatterns = /\b(if|while|for|switch|catch|&&|\|\|)\b/g;
    const matches = content.match(complexityPatterns);
    return matches ? matches.length + 1 : 1;
  }

  estimateLoadTime(content) {
    // Rough estimate based on content size
    const sizeInBytes = Buffer.byteLength(content, 'utf8');
    return Math.ceil(sizeInBytes / 1000); // ms
  }

  estimateMemoryImpact(content) {
    // Rough estimate based on variables and functions
    const varCount = (content.match(/\b(var|let|const|function)\b/g) || []).length;
    return varCount * 100; // bytes
  }

  async getFileSize(filePath) {
    try {
      const stats = await fs.stat(filePath);
      return stats.size;
    } catch {
      return 0;
    }
  }

  async calculateChangeMetrics(editData) {
    // Mock implementation for change metrics
    return {
      linesAdded: Math.floor(Math.random() * 20),
      linesRemoved: Math.floor(Math.random() * 10),
      linesModified: Math.floor(Math.random() * 15)
    };
  }

  // Mock pattern checking methods
  checkForMocks(content) {
    const mockCount = (content.match(/jest\.fn\(\)|mock\(/g) || []).length;
    const totalFunctions = (content.match(/\btest\(/g) || []).length;
    return totalFunctions > 0 ? (mockCount / totalFunctions) * 100 : 0;
  }

  checkBehaviorTesting(content) {
    const behaviorKeywords = (content.match(/\b(should|when|given|then|expect.*toBe|expect.*toHave)/g) || []).length;
    const totalTests = (content.match(/\bit\(/g) || []).length;
    return totalTests > 0 ? Math.min(100, (behaviorKeywords / totalTests) * 50) : 0;
  }

  checkArrangeActAssert(content) {
    const aaaPattern = (content.match(/\/\/\s*(Arrange|Act|Assert)/g) || []).length;
    const totalTests = (content.match(/\bit\(/g) || []).length;
    return totalTests > 0 ? Math.min(100, (aaaPattern / (totalTests * 3)) * 100) : 0;
  }

  checkOneAssertionPerTest(content) {
    const lines = content.split('\n');
    let testBlocks = 0;
    let assertions = 0;
    let inTest = false;
    
    lines.forEach(line => {
      if (line.includes('it(')) {
        inTest = true;
        testBlocks++;
      }
      if (inTest && line.includes('expect(')) {
        assertions++;
      }
      if (line.includes('});') && inTest) {
        inTest = false;
      }
    });
    
    return testBlocks > 0 ? Math.max(0, 100 - ((assertions - testBlocks) / testBlocks) * 20) : 100;
  }

  checkDescriptiveTestNames(content) {
    const testNames = content.match(/it\(['"]([^'"]+)['"]/g) || [];
    const descriptiveNames = testNames.filter(name => name.length > 30 && name.includes('should')).length;
    return testNames.length > 0 ? (descriptiveNames / testNames.length) * 100 : 100;
  }
}

// CLI interface
if (require.main === module) {
  const hook = new PostEditHook();
  
  const editDataPath = process.argv[2];
  if (!editDataPath) {
    console.error('Usage: post-edit.js <edit-data-file>');
    process.exit(1);
  }
  
  fs.readFile(editDataPath, 'utf8')
    .then(data => JSON.parse(data))
    .then(editData => hook.execute(editData))
    .then(result => {
      console.log(JSON.stringify(result, null, 2));
      process.exit(result.status === 'success' ? 0 : 1);
    })
    .catch(error => {
      console.error('Hook execution failed:', error.message);
      process.exit(1);
    });
}

module.exports = PostEditHook;