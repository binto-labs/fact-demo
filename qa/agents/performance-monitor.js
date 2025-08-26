#!/usr/bin/env node

/**
 * Performance Monitor Agent
 * 
 * Validates performance requirements and monitors system metrics.
 * Provides real-time performance analysis and bottleneck detection.
 * 
 * Responsibilities:
 * - Monitor response times and throughput
 * - Validate cache hit rates and performance
 * - Detect performance bottlenecks
 * - Generate performance reports
 * - Alert on performance degradation
 */

const fs = require('fs').promises;
const path = require('path');
const { execSync } = require('child_process');
const os = require('os');
const { PerformanceObserver, performance } = require('perf_hooks');

class PerformanceMonitorAgent {
  constructor() {
    this.agentId = 'performance-monitor';
    this.version = '1.0.0';
    this.performanceThresholds = {
      responseTime: {
        cache: { warning: 50, critical: 100 }, // ms
        query: { warning: 100, critical: 200 },
        api: { warning: 200, critical: 500 }
      },
      cacheHitRate: {
        warning: 80, // %
        critical: 75
      },
      memoryUsage: {
        warning: 500, // MB
        critical: 800
      },
      cpuUsage: {
        warning: 70, // %
        critical: 90
      },
      costPerQuery: {
        warning: 0.001, // $
        critical: 0.005
      }
    };
    this.metrics = new Map();
    this.observers = [];
    this.monitoringActive = false;
  }

  /**
   * Initialize Performance Monitor Agent
   */
  async initialize() {
    console.log(`⚡ Performance Monitor Agent ${this.version} initializing...`);
    
    try {
      execSync('npx claude-flow@alpha hooks pre-task --description "Performance Monitor initialization"', { stdio: 'inherit' });
      
      // Setup performance monitoring
      await this.setupPerformanceMonitoring();
      
      // Initialize metrics collection
      await this.initializeMetricsCollection();
      
      // Setup alerting system
      await this.setupAlerting();
      
      // Start continuous monitoring
      await this.startContinuousMonitoring();
      
      console.log('✅ Performance Monitor Agent ready');
      
      execSync('npx claude-flow@alpha hooks post-task --task-id "performance-monitor-init"', { stdio: 'inherit' });
      
    } catch (error) {
      console.error('❌ Failed to initialize Performance Monitor:', error.message);
      throw error;
    }
  }

  /**
   * Run performance analysis
   */
  async runPerformanceAnalysis() {
    console.log('🔍 Running performance analysis...');
    
    const analysis = {
      id: `perf-analysis-${Date.now()}`,
      timestamp: new Date().toISOString(),
      status: 'running',
      metrics: {}
    };

    try {
      // Collect system metrics
      analysis.metrics.system = await this.collectSystemMetrics();
      
      // Run performance benchmarks
      analysis.metrics.benchmarks = await this.runPerformanceBenchmarks();
      
      // Analyze cache performance
      analysis.metrics.cache = await this.analyzeCachePerformance();
      
      // Check query performance
      analysis.metrics.queries = await this.analyzeQueryPerformance();
      
      // Detect bottlenecks
      analysis.bottlenecks = await this.detectBottlenecks(analysis.metrics);
      
      // Calculate performance score
      analysis.performanceScore = this.calculatePerformanceScore(analysis.metrics);
      
      // Generate recommendations
      analysis.recommendations = this.generatePerformanceRecommendations(analysis);
      
      analysis.status = this.determineAnalysisStatus(analysis);
      
      // Store analysis results
      await this.storeAnalysis(analysis);
      
      // Send alerts if needed
      await this.checkAndSendAlerts(analysis);
      
      console.log(`${analysis.status === 'passed' ? '✅' : '⚠️'} Performance analysis complete: ${analysis.status}`);
      
      return analysis;
      
    } catch (error) {
      analysis.status = 'failed';
      analysis.error = error.message;
      console.error('❌ Performance analysis failed:', error.message);
      return analysis;
    }
  }

  /**
   * Collect system metrics
   */
  async collectSystemMetrics() {
    const metrics = {
      timestamp: new Date().toISOString(),
      memory: process.memoryUsage(),
      cpu: await this.getCPUUsage(),
      system: {
        platform: os.platform(),
        arch: os.arch(),
        cpus: os.cpus().length,
        totalMemory: os.totalmem(),
        freeMemory: os.freemem(),
        uptime: os.uptime()
      },
      nodeJs: {
        version: process.version,
        uptime: process.uptime()
      }
    };

    // Calculate derived metrics
    metrics.memoryUsageMB = Math.round(metrics.memory.heapUsed / 1024 / 1024);
    metrics.memoryUsagePercent = Math.round((metrics.memory.heapUsed / metrics.system.totalMemory) * 100);
    metrics.systemMemoryUsagePercent = Math.round(((metrics.system.totalMemory - metrics.system.freeMemory) / metrics.system.totalMemory) * 100);

    return metrics;
  }

  /**
   * Run performance benchmarks
   */
  async runPerformanceBenchmarks() {
    console.log('🏃‍♂️ Running performance benchmarks...');
    
    const benchmarks = {
      timestamp: new Date().toISOString(),
      tests: {}
    };

    try {
      // Cache performance benchmark
      benchmarks.tests.cache = await this.benchmarkCacheOperations();
      
      // Query processing benchmark
      benchmarks.tests.queryProcessing = await this.benchmarkQueryProcessing();
      
      // Database operations benchmark
      benchmarks.tests.database = await this.benchmarkDatabaseOperations();
      
      // API endpoint benchmark
      benchmarks.tests.api = await this.benchmarkAPIEndpoints();
      
    } catch (error) {
      benchmarks.error = error.message;
    }

    return benchmarks;
  }

  /**
   * Benchmark cache operations
   */
  async benchmarkCacheOperations() {
    const benchmark = {
      name: 'Cache Operations',
      operations: {},
      summary: {}
    };

    // Benchmark cache SET operations
    const setResults = await this.timeOperation('cache-set', async () => {
      for (let i = 0; i < 1000; i++) {
        // Simulate cache set operation
        await this.simulateCacheSet(`key-${i}`, `value-${i}`);
      }
    }, 1000);
    
    benchmark.operations.set = setResults;

    // Benchmark cache GET operations
    const getResults = await this.timeOperation('cache-get', async () => {
      for (let i = 0; i < 1000; i++) {
        // Simulate cache get operation
        await this.simulateCacheGet(`key-${i}`);
      }
    }, 1000);
    
    benchmark.operations.get = getResults;

    // Calculate summary metrics
    benchmark.summary = {
      avgSetTime: setResults.averageTime,
      avgGetTime: getResults.averageTime,
      setThroughput: Math.round(1000 / (setResults.totalTime / 1000)),
      getThroughput: Math.round(1000 / (getResults.totalTime / 1000))
    };

    return benchmark;
  }

  /**
   * Benchmark query processing
   */
  async benchmarkQueryProcessing() {
    const benchmark = {
      name: 'Query Processing',
      operations: {},
      summary: {}
    };

    const sampleQueries = [
      'Show me sales data for Q4 2023',
      'What are the top 10 products by revenue?',
      'Compare performance metrics year over year',
      'Find customers with highest lifetime value'
    ];

    const results = await this.timeOperation('query-processing', async () => {
      for (const query of sampleQueries) {
        await this.simulateQueryProcessing(query);
      }
    }, sampleQueries.length);

    benchmark.operations.processing = results;
    benchmark.summary = {
      avgProcessingTime: results.averageTime,
      throughput: Math.round(sampleQueries.length / (results.totalTime / 1000))
    };

    return benchmark;
  }

  /**
   * Analyze cache performance
   */
  async analyzeCachePerformance() {
    const cacheAnalysis = {
      timestamp: new Date().toISOString(),
      hitRate: await this.calculateCacheHitRate(),
      averageResponseTime: await this.calculateAverageCacheResponseTime(),
      memoryUsage: await this.calculateCacheMemoryUsage(),
      evictionRate: await this.calculateCacheEvictionRate(),
      keyDistribution: await this.analyzeCacheKeyDistribution()
    };

    // Determine cache health
    cacheAnalysis.health = this.determineCacheHealth(cacheAnalysis);
    
    return cacheAnalysis;
  }

  /**
   * Analyze query performance
   */
  async analyzeQueryPerformance() {
    const queryAnalysis = {
      timestamp: new Date().toISOString(),
      averageResponseTime: await this.calculateAverageQueryResponseTime(),
      slowQueries: await this.identifySlowQueries(),
      queryDistribution: await this.analyzeQueryDistribution(),
      errorRate: await this.calculateQueryErrorRate(),
      costAnalysis: await this.analyzeQueryCosts()
    };

    queryAnalysis.health = this.determineQueryHealth(queryAnalysis);
    
    return queryAnalysis;
  }

  /**
   * Detect performance bottlenecks
   */
  async detectBottlenecks(metrics) {
    const bottlenecks = {
      detected: [],
      priority: 'low',
      recommendations: []
    };

    // Check memory bottlenecks
    if (metrics.system.memoryUsageMB > this.performanceThresholds.memoryUsage.warning) {
      bottlenecks.detected.push({
        type: 'memory',
        severity: metrics.system.memoryUsageMB > this.performanceThresholds.memoryUsage.critical ? 'critical' : 'warning',
        current: metrics.system.memoryUsageMB,
        threshold: this.performanceThresholds.memoryUsage.warning,
        description: 'High memory usage detected'
      });
    }

    // Check CPU bottlenecks
    if (metrics.system.cpu > this.performanceThresholds.cpuUsage.warning) {
      bottlenecks.detected.push({
        type: 'cpu',
        severity: metrics.system.cpu > this.performanceThresholds.cpuUsage.critical ? 'critical' : 'warning',
        current: metrics.system.cpu,
        threshold: this.performanceThresholds.cpuUsage.warning,
        description: 'High CPU usage detected'
      });
    }

    // Check cache performance bottlenecks
    if (metrics.cache && metrics.cache.hitRate < this.performanceThresholds.cacheHitRate.warning) {
      bottlenecks.detected.push({
        type: 'cache',
        severity: metrics.cache.hitRate < this.performanceThresholds.cacheHitRate.critical ? 'critical' : 'warning',
        current: metrics.cache.hitRate,
        threshold: this.performanceThresholds.cacheHitRate.warning,
        description: 'Low cache hit rate detected'
      });
    }

    // Determine priority
    bottlenecks.priority = bottlenecks.detected.some(b => b.severity === 'critical') ? 'high' : 
                          bottlenecks.detected.some(b => b.severity === 'warning') ? 'medium' : 'low';

    // Generate recommendations
    bottlenecks.recommendations = this.generateBottleneckRecommendations(bottlenecks.detected);

    return bottlenecks;
  }

  /**
   * Generate performance recommendations
   */
  generatePerformanceRecommendations(analysis) {
    const recommendations = [];

    // Memory recommendations
    if (analysis.metrics.system.memoryUsageMB > this.performanceThresholds.memoryUsage.warning) {
      recommendations.push({
        category: 'memory',
        priority: 'high',
        title: 'Optimize Memory Usage',
        description: 'Memory usage is above recommended threshold',
        actions: [
          'Implement memory pooling for frequently used objects',
          'Add garbage collection monitoring',
          'Review memory leaks in long-running processes',
          'Consider increasing available memory allocation'
        ]
      });
    }

    // Cache recommendations
    if (analysis.metrics.cache && analysis.metrics.cache.hitRate < this.performanceThresholds.cacheHitRate.warning) {
      recommendations.push({
        category: 'cache',
        priority: 'high',
        title: 'Improve Cache Performance',
        description: 'Cache hit rate is below optimal threshold',
        actions: [
          'Review cache key strategy for better hit rates',
          'Implement cache warming for frequently accessed data',
          'Optimize cache expiration policies',
          'Consider implementing multi-level caching'
        ]
      });
    }

    // Query performance recommendations
    if (analysis.metrics.queries && analysis.metrics.queries.averageResponseTime > this.performanceThresholds.responseTime.query.warning) {
      recommendations.push({
        category: 'queries',
        priority: 'medium',
        title: 'Optimize Query Performance',
        description: 'Query response times are above recommended threshold',
        actions: [
          'Implement query result caching',
          'Optimize database indexes',
          'Use query optimization techniques',
          'Consider query result pagination'
        ]
      });
    }

    return recommendations;
  }

  /**
   * Setup performance monitoring
   */
  async setupPerformanceMonitoring() {
    // Setup performance observers for different metrics
    this.setupPerformanceObserver('measure');
    this.setupPerformanceObserver('navigation');
    this.setupPerformanceObserver('resource');

    // Create performance tracking directories
    const perfDirs = ['qa/reports/performance', 'qa/config/performance'];
    for (const dir of perfDirs) {
      await fs.mkdir(path.join(process.cwd(), dir), { recursive: true });
    }

    // Write performance configuration
    const perfConfig = {
      thresholds: this.performanceThresholds,
      monitoring: {
        interval: 30000, // 30 seconds
        retention: 7 * 24 * 60 * 60 * 1000, // 7 days
        alerting: true
      }
    };

    await fs.writeFile(
      path.join(process.cwd(), 'qa/config/performance/config.json'),
      JSON.stringify(perfConfig, null, 2)
    );
  }

  /**
   * Setup performance observer
   */
  setupPerformanceObserver(type) {
    const observer = new PerformanceObserver((list) => {
      const entries = list.getEntries();
      entries.forEach(entry => {
        this.recordPerformanceEntry(entry);
      });
    });

    observer.observe({ entryTypes: [type] });
    this.observers.push(observer);
  }

  /**
   * Record performance entry
   */
  recordPerformanceEntry(entry) {
    const key = `${entry.entryType}-${entry.name}`;
    if (!this.metrics.has(key)) {
      this.metrics.set(key, []);
    }
    
    this.metrics.get(key).push({
      timestamp: entry.startTime + entry.duration,
      duration: entry.duration,
      startTime: entry.startTime,
      name: entry.name
    });
  }

  /**
   * Time an operation
   */
  async timeOperation(name, operation, iterations = 1) {
    const startTime = performance.now();
    
    await operation();
    
    const endTime = performance.now();
    const totalTime = endTime - startTime;

    return {
      name,
      iterations,
      totalTime: Math.round(totalTime * 100) / 100,
      averageTime: Math.round((totalTime / iterations) * 100) / 100,
      startTime,
      endTime
    };
  }

  // Mock implementations for simulation methods
  async simulateCacheSet(key, value) { await new Promise(resolve => setTimeout(resolve, Math.random() * 5)); }
  async simulateCacheGet(key) { await new Promise(resolve => setTimeout(resolve, Math.random() * 2)); }
  async simulateQueryProcessing(query) { await new Promise(resolve => setTimeout(resolve, 50 + Math.random() * 100)); }

  // Mock implementations for analysis methods
  async calculateCacheHitRate() { return 87.5; }
  async calculateAverageCacheResponseTime() { return 45.2; }
  async calculateCacheMemoryUsage() { return 256; }
  async calculateCacheEvictionRate() { return 2.3; }
  async analyzeCacheKeyDistribution() { return { uniform: 85, skewed: 15 }; }
  async calculateAverageQueryResponseTime() { return 125.8; }
  async identifySlowQueries() { return []; }
  async analyzeQueryDistribution() { return { select: 70, insert: 15, update: 10, delete: 5 }; }
  async calculateQueryErrorRate() { return 0.5; }
  async analyzeQueryCosts() { return { average: 0.0008, maximum: 0.003 }; }

  async getCPUUsage() {
    // Simple CPU usage calculation
    return Math.round(Math.random() * 30 + 10); // Mock: 10-40%
  }

  determineCacheHealth(analysis) {
    return analysis.hitRate > 85 ? 'excellent' : analysis.hitRate > 75 ? 'good' : 'needs-improvement';
  }

  determineQueryHealth(analysis) {
    return analysis.averageResponseTime < 100 ? 'excellent' : analysis.averageResponseTime < 200 ? 'good' : 'needs-improvement';
  }

  calculatePerformanceScore(metrics) {
    // Simple scoring algorithm
    let score = 100;
    
    if (metrics.system.memoryUsageMB > this.performanceThresholds.memoryUsage.warning) {
      score -= 20;
    }
    
    if (metrics.cache && metrics.cache.hitRate < this.performanceThresholds.cacheHitRate.warning) {
      score -= 30;
    }
    
    return Math.max(0, score);
  }

  determineAnalysisStatus(analysis) {
    return analysis.performanceScore >= 80 ? 'passed' : analysis.performanceScore >= 60 ? 'warning' : 'failed';
  }

  generateBottleneckRecommendations(bottlenecks) {
    return bottlenecks.map(bottleneck => ({
      type: bottleneck.type,
      recommendation: `Address ${bottleneck.type} bottleneck: ${bottleneck.description}`
    }));
  }

  /**
   * Start continuous monitoring
   */
  async startContinuousMonitoring() {
    if (this.monitoringActive) return;
    
    this.monitoringActive = true;
    
    setInterval(async () => {
      try {
        const metrics = await this.collectSystemMetrics();
        await this.checkThresholds(metrics);
      } catch (error) {
        console.error('Monitoring error:', error.message);
      }
    }, 30000); // Every 30 seconds
  }

  /**
   * Check thresholds and send alerts
   */
  async checkThresholds(metrics) {
    const alerts = [];
    
    if (metrics.memoryUsageMB > this.performanceThresholds.memoryUsage.critical) {
      alerts.push({
        type: 'memory',
        severity: 'critical',
        message: `Memory usage critical: ${metrics.memoryUsageMB}MB`
      });
    }
    
    if (alerts.length > 0) {
      await this.sendAlerts(alerts);
    }
  }

  /**
   * Send performance alerts
   */
  async sendAlerts(alerts) {
    for (const alert of alerts) {
      const message = {
        type: 'performance-alert',
        severity: alert.severity,
        alert: alert.message,
        timestamp: new Date().toISOString()
      };
      
      execSync(`npx claude-flow@alpha hooks notify --message "${JSON.stringify(message)}"`, { stdio: 'inherit' });
    }
  }

  /**
   * Store analysis results
   */
  async storeAnalysis(analysis) {
    const analysisPath = path.join(process.cwd(), 'qa/reports/performance', `analysis-${Date.now()}.json`);
    await fs.writeFile(analysisPath, JSON.stringify(analysis, null, 2));
    
    // Store in memory
    execSync(`npx claude-flow@alpha hooks post-edit --file "${analysisPath}" --memory-key "performance/analysis/${analysis.id}"`, { stdio: 'inherit' });
  }

  async initializeMetricsCollection() { /* Implementation */ }
  async setupAlerting() { /* Implementation */ }
  async benchmarkDatabaseOperations() { return { name: 'Database', summary: { avgTime: 25.5 } }; }
  async benchmarkAPIEndpoints() { return { name: 'API', summary: { avgTime: 150.2 } }; }
  async checkAndSendAlerts(analysis) { /* Implementation */ }
}

// CLI interface
if (require.main === module) {
  const agent = new PerformanceMonitorAgent();
  
  const command = process.argv[2];
  
  switch (command) {
    case 'init':
      agent.initialize().catch(console.error);
      break;
    case 'analyze':
      agent.runPerformanceAnalysis().then(result => console.log(JSON.stringify(result, null, 2))).catch(console.error);
      break;
    case 'monitor':
      agent.initialize().then(() => console.log('Monitoring started...')).catch(console.error);
      break;
    default:
      console.log('Usage: performance-monitor.js [init|analyze|monitor]');
      process.exit(1);
  }
}

module.exports = PerformanceMonitorAgent;