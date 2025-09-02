/**
 * Improved FACT Adapter with proper error handling and logging
 */

const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs').promises;

class ImprovedFACTAdapter {
  constructor(config = {}) {
    this.factPath = config.factPath || process.env.FACT_PATH || '/workspaces/FACT';
    this.pythonCmd = config.pythonCmd || 'python3';
    this.queryScript = 'query_clean.py';
    this.initialized = false;
    this.initPromise = null;
  }

  /**
   * Ensure FACT is initialized (one-time setup)
   */
  async ensureInitialized() {
    if (this.initialized) return true;
    
    if (!this.initPromise) {
      this.initPromise = this._initialize();
    }
    
    return this.initPromise;
  }

  async _initialize() {
    try {
      // Check if required files exist
      const scriptPath = path.join(this.factPath, this.queryScript);
      const envPath = path.join(this.factPath, '.env');
      
      await fs.access(scriptPath);
      await fs.access(envPath);
      
      // Do a warm-up query to initialize the driver
      await this._executeQuery("SELECT 1");
      
      this.initialized = true;
      return true;
    } catch (error) {
      console.error('FACT initialization failed:', error);
      throw new Error(`FACT initialization failed: ${error.message}`);
    }
  }

  /**
   * Execute a query with proper timeout and error handling
   */
  async _executeQuery(text, timeout = 45000) {
    return new Promise((resolve, reject) => {
      const startTime = Date.now();
      let killed = false;
      
      const proc = spawn(this.pythonCmd, [
        this.queryScript, text
      ], { 
        cwd: this.factPath,
        env: {
          ...process.env,
          PYTHONUNBUFFERED: '1',
          LOG_LEVEL: 'CRITICAL'
        }
      });
      
      let output = '';
      let error = '';
      
      proc.stdout.on('data', (data) => {
        output += data.toString();
      });
      
      proc.stderr.on('data', (data) => {
        const str = data.toString();
        // Only capture real errors, not logs
        if (str.includes('Error:')) {
          error += str;
        }
      });
      
      proc.on('error', (err) => {
        reject(new Error(`Process error: ${err.message}`));
      });
      
      proc.on('close', (code) => {
        if (killed) return;
        
        const responseTime = Date.now() - startTime;
        
        if (code !== 0 && error) {
          reject(new Error(error));
          return;
        }
        
        resolve({
          success: code === 0,
          result: output.trim(),
          error: error,
          responseTime: responseTime,
          cacheHit: responseTime < 100, // Assume cache hit if < 100ms
          cost: responseTime < 100 ? 0.0003 : 0.025
        });
      });
      
      // Timeout with proper cleanup
      setTimeout(() => {
        if (!killed) {
          killed = true;
          proc.kill('SIGTERM');
          setTimeout(() => {
            if (!proc.killed) {
              proc.kill('SIGKILL');
            }
          }, 1000);
          reject(new Error(`Query timeout after ${timeout}ms`));
        }
      }, timeout);
    });
  }

  /**
   * Execute a natural language query through FACT
   */
  async query(text) {
    // Ensure initialization on first query
    await this.ensureInitialized();
    
    return this._executeQuery(text);
  }

  /**
   * Validate FACT is working
   */
  async validate() {
    try {
      const result = await this._executeQuery("SELECT 'test'", 5000);
      return {
        valid: result.success,
        message: 'FACT validation successful'
      };
    } catch (error) {
      return {
        valid: false,
        message: `FACT validation failed: ${error.message}`
      };
    }
  }

  /**
   * Get cache statistics from FACT (placeholder for now)
   */
  async getCacheStats() {
    // TODO: Implement actual cache stats retrieval
    return {
      hit_rate: 0,
      total_queries: 0,
      cache_hits: 0,
      avg_response_time: 0
    };
  }
}

module.exports = ImprovedFACTAdapter;