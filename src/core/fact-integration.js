/**
 * FACT Core Integration Layer
 * Connects the demo to FACT's cache-first architecture
 */

import { CacheManager } from '../../lib/fact/src/cache/manager.js';
import { QueryProcessor } from '../../lib/fact/src/core/driver.js';
import { ToolExecutor } from '../../lib/fact/src/tools/executor.js';

// For npm dependency approach, use:
// import { CacheManager } from 'fact-core/cache';
// import { QueryProcessor } from 'fact-core/core';
// import { ToolExecutor } from 'fact-core/tools';

/**
 * FACT Integration Configuration
 */
export class FACTIntegration {
  constructor(config = {}) {
    this.config = {
      cache: {
        maxMemory: config.maxMemory || 100 * 1024 * 1024, // 100MB
        ttl: config.ttl || 3600, // 1 hour default
        strategy: config.cacheStrategy || 'lru'
      },
      query: {
        llmProvider: config.llmProvider || 'anthropic',
        apiKey: config.apiKey || process.env.ANTHROPIC_API_KEY,
        model: config.model || 'claude-3-sonnet-20240229'
      },
      tools: {
        rateLimit: config.rateLimit || 60, // requests per minute
        timeout: config.timeout || 30000, // 30 seconds
        readOnly: config.readOnly !== false // default true for safety
      }
    };

    this.initializeComponents();
  }

  /**
   * Initialize FACT components
   */
  async initializeComponents() {
    // Initialize cache manager
    this.cache = new CacheManager(this.config.cache);
    
    // Initialize query processor
    this.queryProcessor = new QueryProcessor({
      ...this.config.query,
      cache: this.cache
    });
    
    // Initialize tool executor
    this.toolExecutor = new ToolExecutor({
      ...this.config.tools,
      cache: this.cache
    });

    await this.cache.initialize();
    console.log('✅ FACT integration initialized');
  }

  /**
   * Process a natural language query
   */
  async query(naturalLanguageQuery) {
    const startTime = Date.now();
    
    try {
      // Check cache first
      const cacheKey = this.queryProcessor.generateCacheKey(naturalLanguageQuery);
      const cached = await this.cache.get(cacheKey);
      
      if (cached) {
        return {
          result: cached.value,
          fromCache: true,
          responseTime: Date.now() - startTime,
          cacheKey
        };
      }

      // Process query through FACT
      const result = await this.queryProcessor.process(naturalLanguageQuery);
      
      // Store in cache
      await this.cache.set(cacheKey, result, this.config.cache.ttl);
      
      return {
        result,
        fromCache: false,
        responseTime: Date.now() - startTime,
        cacheKey
      };
    } catch (error) {
      console.error('Query processing error:', error);
      throw error;
    }
  }

  /**
   * Get cache statistics
   */
  getCacheStats() {
    return this.cache.getStats();
  }

  /**
   * Clear cache
   */
  async clearCache() {
    return this.cache.clear();
  }

  /**
   * Shutdown gracefully
   */
  async shutdown() {
    await this.cache.shutdown();
    console.log('✅ FACT integration shutdown complete');
  }
}