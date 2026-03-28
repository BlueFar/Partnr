const http = require('http');
const https = require('https');
const crypto = require('crypto');

/**
 * Load testing script for subscription system
 * Tests concurrent subscription status checks
 */

class SubscriptionLoadTester {
  constructor(config = {}) {
    this.config = {
      baseUrl: config.baseUrl || 'https://your-firebase-functions-url.com/api/v1',
      concurrentUsers: config.concurrentUsers || 1000,
      testDurationMs: config.testDurationMs || 60000, // 1 minute
      rampUpTimeMs: config.rampUpTimeMs || 10000, // 10 seconds
      apiKey: config.apiKey || process.env.FIREBASE_API_KEY,
      authTokens: config.authTokens || [],
      ...config
    };
    
    this.results = {
      totalRequests: 0,
      successfulRequests: 0,
      failedRequests: 0,
      rateLimitedRequests: 0,
      averageResponseTime: 0,
      p95ResponseTime: 0,
      p99ResponseTime: 0,
      responseTimes: [],
      errors: [],
      throughput: 0
    };
    
    this.startTime = null;
    this.activeUsers = 0;
  }

  /**
   * Generate test authentication tokens
   */
  async generateTestTokens(count = 100) {
    console.log(`Generating ${count} test authentication tokens...`);
    
    // In a real scenario, you would create actual Firebase auth tokens
    // For this test, we'll simulate with mock tokens
    const tokens = [];
    for (let i = 0; i < count; i++) {
      tokens.push(`test-token-${i}-${crypto.randomBytes(16).toString('hex')}`);
    }
    
    this.config.authTokens = tokens;
    console.log(`Generated ${tokens.length} test tokens`);
    return tokens;
  }

  /**
   * Make HTTP request with promise
   */
  makeRequest(endpoint, token, requestId) {
    return new Promise((resolve) => {
      const startTime = Date.now();
      const url = new URL(`${this.config.baseUrl}${endpoint}`);
      const isHttps = url.protocol === 'https:';
      const httpModule = isHttps ? https : http;

      const options = {
        hostname: url.hostname,
        port: url.port || (isHttps ? 443 : 80),
        path: url.pathname + url.search,
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'User-Agent': `LoadTester/1.0 (Request-${requestId})`
        },
        timeout: 30000
      };

      const req = httpModule.request(options, (res) => {
        let data = '';
        
        res.on('data', (chunk) => {
          data += chunk;
        });
        
        res.on('end', () => {
          const endTime = Date.now();
          const responseTime = endTime - startTime;
          
          resolve({
            statusCode: res.statusCode,
            responseTime,
            success: res.statusCode < 400,
            rateLimited: res.statusCode === 429,
            data: data ? JSON.parse(data) : null,
            headers: res.headers
          });
        });
      });

      req.on('error', (error) => {
        const endTime = Date.now();
        const responseTime = endTime - startTime;
        
        resolve({
          statusCode: 0,
          responseTime,
          success: false,
          rateLimited: false,
          error: error.message,
          data: null
        });
      });

      req.on('timeout', () => {
        req.destroy();
        const endTime = Date.now();
        const responseTime = endTime - startTime;
        
        resolve({
          statusCode: 0,
          responseTime,
          success: false,
          rateLimited: false,
          error: 'Request timeout',
          data: null
        });
      });

      req.end();
    });
  }

  /**
   * Simulate a single user's subscription checks
   */
  async simulateUser(userId, token) {
    const userResults = {
      requests: 0,
      successes: 0,
      failures: 0,
      rateLimited: 0,
      responseTimes: []
    };

    this.activeUsers++;
    
    const userStartTime = Date.now();
    const endTime = userStartTime + this.config.testDurationMs;

    while (Date.now() < endTime) {
      try {
        // Test different subscription endpoints
        const endpoints = [
          '/subscription/status',
          '/subscription/limits',
          '/subscription/plans',
          '/projects', // Test resource access
        ];

        const endpoint = endpoints[Math.floor(Math.random() * endpoints.length)];
        const requestId = `${userId}-${userResults.requests}`;
        
        const result = await this.makeRequest(endpoint, token, requestId);
        
        userResults.requests++;
        userResults.responseTimes.push(result.responseTime);
        
        if (result.success) {
          userResults.successes++;
        } else {
          userResults.failures++;
        }
        
        if (result.rateLimited) {
          userResults.rateLimited++;
        }

        if (!result.success && result.error) {
          this.results.errors.push({
            userId,
            endpoint,
            error: result.error,
            statusCode: result.statusCode,
            timestamp: Date.now()
          });
        }

        // Add realistic delay between requests (0.5-2 seconds)
        const delay = 500 + Math.random() * 1500;
        await new Promise(resolve => setTimeout(resolve, delay));
        
      } catch (error) {
        userResults.failures++;
        this.results.errors.push({
          userId,
          error: error.message,
          timestamp: Date.now()
        });
      }
    }

    this.activeUsers--;
    return userResults;
  }

  /**
   * Run the load test
   */
  async runTest() {
    console.log('Starting subscription system load test...');
    console.log(`Configuration:`, {
      concurrentUsers: this.config.concurrentUsers,
      testDurationMs: this.config.testDurationMs,
      rampUpTimeMs: this.config.rampUpTimeMs,
      baseUrl: this.config.baseUrl
    });

    // Generate test tokens if not provided
    if (this.config.authTokens.length === 0) {
      await this.generateTestTokens(Math.min(this.config.concurrentUsers, 100));
    }

    this.startTime = Date.now();
    const userPromises = [];

    // Ramp up users gradually
    const rampUpInterval = this.config.rampUpTimeMs / this.config.concurrentUsers;

    for (let i = 0; i < this.config.concurrentUsers; i++) {
      const token = this.config.authTokens[i % this.config.authTokens.length];
      
      setTimeout(() => {
        const userPromise = this.simulateUser(i, token);
        userPromises.push(userPromise);
      }, i * rampUpInterval);
    }

    // Wait for ramp up to complete
    await new Promise(resolve => setTimeout(resolve, this.config.rampUpTimeMs));

    console.log(`Ramped up to ${this.config.concurrentUsers} concurrent users`);
    console.log('Load test in progress...');

    // Monitor progress
    const progressInterval = setInterval(() => {
      console.log(`Active users: ${this.activeUsers}, Total requests: ${this.results.totalRequests}`);
    }, 5000);

    // Wait for all users to complete
    const userResults = await Promise.all(userPromises);
    clearInterval(progressInterval);

    // Calculate results
    this.calculateResults(userResults);
    this.displayResults();

    return this.results;
  }

  /**
   * Calculate test results
   */
  calculateResults(userResults) {
    userResults.forEach(userResult => {
      this.results.totalRequests += userResult.requests;
      this.results.successfulRequests += userResult.successes;
      this.results.failedRequests += userResult.failures;
      this.results.rateLimitedRequests += userResult.rateLimited;
      this.results.responseTimes.push(...userResult.responseTimes);
    });

    // Calculate statistics
    if (this.results.responseTimes.length > 0) {
      const sortedTimes = this.results.responseTimes.sort((a, b) => a - b);
      
      this.results.averageResponseTime = 
        this.results.responseTimes.reduce((sum, time) => sum + time, 0) / 
        this.results.responseTimes.length;

      this.results.p95ResponseTime = 
        sortedTimes[Math.floor(sortedTimes.length * 0.95)];
      
      this.results.p99ResponseTime = 
        sortedTimes[Math.floor(sortedTimes.length * 0.99)];
    }

    const testDurationSeconds = this.config.testDurationMs / 1000;
    this.results.throughput = this.results.totalRequests / testDurationSeconds;
  }

  /**
   * Display test results
   */
  displayResults() {
    console.log('\n=== SUBSCRIPTION LOAD TEST RESULTS ===');
    console.log(`Total Requests: ${this.results.totalRequests}`);
    console.log(`Successful Requests: ${this.results.successfulRequests} (${((this.results.successfulRequests / this.results.totalRequests) * 100).toFixed(2)}%)`);
    console.log(`Failed Requests: ${this.results.failedRequests} (${((this.results.failedRequests / this.results.totalRequests) * 100).toFixed(2)}%)`);
    console.log(`Rate Limited Requests: ${this.results.rateLimitedRequests} (${((this.results.rateLimitedRequests / this.results.totalRequests) * 100).toFixed(2)}%)`);
    console.log(`Average Response Time: ${this.results.averageResponseTime.toFixed(2)}ms`);
    console.log(`95th Percentile Response Time: ${this.results.p95ResponseTime}ms`);
    console.log(`99th Percentile Response Time: ${this.results.p99ResponseTime}ms`);
    console.log(`Throughput: ${this.results.throughput.toFixed(2)} requests/second`);

    // Performance assessment
    console.log('\n=== PERFORMANCE ASSESSMENT ===');
    
    const successRate = (this.results.successfulRequests / this.results.totalRequests) * 100;
    const avgResponseTime = this.results.averageResponseTime;
    const p95ResponseTime = this.results.p95ResponseTime;

    console.log(`✅ Success Rate: ${successRate.toFixed(2)}% ${successRate >= 99 ? '(EXCELLENT)' : successRate >= 95 ? '(GOOD)' : '(NEEDS IMPROVEMENT)'}`);
    console.log(`⏱️  Average Response Time: ${avgResponseTime.toFixed(2)}ms ${avgResponseTime <= 200 ? '(EXCELLENT)' : avgResponseTime <= 500 ? '(GOOD)' : '(NEEDS IMPROVEMENT)'}`);
    console.log(`📊 95th Percentile: ${p95ResponseTime}ms ${p95ResponseTime <= 1000 ? '(ACCEPTABLE)' : '(NEEDS IMPROVEMENT)'}`);
    console.log(`🚀 Throughput: ${this.results.throughput.toFixed(2)} req/s`);

    // Requirements check (from story acceptance criteria)
    const supports1000Concurrent = this.results.successfulRequests >= (this.config.concurrentUsers * 0.95);
    const meetsResponseTimeSLA = this.results.averageResponseTime <= 200;

    console.log('\n=== REQUIREMENTS CHECK ===');
    console.log(`📋 Supports 1000+ concurrent subscription checks: ${supports1000Concurrent ? '✅ PASS' : '❌ FAIL'}`);
    console.log(`📋 Response time within 200ms SLA: ${meetsResponseTimeSLA ? '✅ PASS' : '❌ FAIL'}`);

    if (this.results.errors.length > 0) {
      console.log('\n=== ERROR SUMMARY ===');
      const errorTypes = {};
      this.results.errors.forEach(error => {
        const key = error.error || `HTTP ${error.statusCode}`;
        errorTypes[key] = (errorTypes[key] || 0) + 1;
      });

      Object.entries(errorTypes).forEach(([error, count]) => {
        console.log(`${error}: ${count} occurrences`);
      });
    }
  }

  /**
   * Export results to JSON file
   */
  exportResults(filename = `load-test-results-${Date.now()}.json`) {
    const fs = require('fs');
    const resultsWithConfig = {
      config: this.config,
      results: this.results,
      timestamp: new Date().toISOString()
    };

    fs.writeFileSync(filename, JSON.stringify(resultsWithConfig, null, 2));
    console.log(`\nResults exported to ${filename}`);
  }
}

/**
 * Run the load test
 */
async function runLoadTest() {
  const tester = new SubscriptionLoadTester({
    baseUrl: process.env.API_BASE_URL || 'http://localhost:5001/your-project/us-central1/api/v1',
    concurrentUsers: parseInt(process.env.CONCURRENT_USERS) || 1000,
    testDurationMs: parseInt(process.env.TEST_DURATION_MS) || 60000,
    rampUpTimeMs: parseInt(process.env.RAMP_UP_TIME_MS) || 10000
  });

  try {
    const results = await tester.runTest();
    tester.exportResults();
    
    // Exit with appropriate code
    const successRate = (results.successfulRequests / results.totalRequests) * 100;
    const meetsPerformanceReq = results.averageResponseTime <= 200;
    
    if (successRate >= 95 && meetsPerformanceReq) {
      console.log('\n🎉 Load test PASSED all requirements!');
      process.exit(0);
    } else {
      console.log('\n❌ Load test FAILED to meet requirements');
      process.exit(1);
    }
  } catch (error) {
    console.error('Load test failed:', error);
    process.exit(1);
  }
}

// Export for use as module
module.exports = SubscriptionLoadTester;

// Run if called directly
if (require.main === module) {
  runLoadTest();
}