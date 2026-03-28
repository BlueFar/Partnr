const http = require('http');
const https = require('https');
const crypto = require('crypto');

/**
 * Security testing for subscription system
 * Tests various attack vectors and bypass attempts
 */

class SubscriptionSecurityTester {
  constructor(config = {}) {
    this.config = {
      baseUrl: config.baseUrl || 'https://your-firebase-functions-url.com/api/v1',
      validAuthToken: config.validAuthToken || 'valid-test-token',
      expiredAuthToken: config.expiredAuthToken || 'expired-test-token',
      invalidAuthToken: config.invalidAuthToken || 'invalid-test-token',
      ...config
    };
    
    this.results = {
      totalTests: 0,
      passedTests: 0,
      failedTests: 0,
      vulnerabilities: [],
      securityIssues: [],
      testResults: []
    };
  }

  /**
   * Make HTTP request for security testing
   */
  async makeSecurityRequest(endpoint, options = {}) {
    return new Promise((resolve) => {
      const url = new URL(`${this.config.baseUrl}${endpoint}`);
      const isHttps = url.protocol === 'https:';
      const httpModule = isHttps ? https : http;

      const requestOptions = {
        hostname: url.hostname,
        port: url.port || (isHttps ? 443 : 80),
        path: url.pathname + url.search,
        method: options.method || 'GET',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'SecurityTester/1.0',
          ...options.headers
        },
        timeout: 10000
      };

      let postData = '';
      if (options.body) {
        postData = JSON.stringify(options.body);
        requestOptions.headers['Content-Length'] = Buffer.byteLength(postData);
      }

      const req = httpModule.request(requestOptions, (res) => {
        let data = '';
        
        res.on('data', (chunk) => {
          data += chunk;
        });
        
        res.on('end', () => {
          try {
            resolve({
              statusCode: res.statusCode,
              headers: res.headers,
              body: data ? JSON.parse(data) : null,
              rawBody: data
            });
          } catch (error) {
            resolve({
              statusCode: res.statusCode,
              headers: res.headers,
              body: null,
              rawBody: data,
              parseError: error.message
            });
          }
        });
      });

      req.on('error', (error) => {
        resolve({
          statusCode: 0,
          error: error.message,
          body: null
        });
      });

      req.on('timeout', () => {
        req.destroy();
        resolve({
          statusCode: 0,
          error: 'Request timeout',
          body: null
        });
      });

      if (postData) {
        req.write(postData);
      }

      req.end();
    });
  }

  /**
   * Record test result
   */
  recordTest(testName, passed, details = {}) {
    this.results.totalTests++;
    
    if (passed) {
      this.results.passedTests++;
    } else {
      this.results.failedTests++;
      if (details.vulnerability) {
        this.results.vulnerabilities.push({
          test: testName,
          severity: details.severity || 'medium',
          description: details.description,
          recommendation: details.recommendation
        });
      }
    }

    this.results.testResults.push({
      name: testName,
      passed,
      ...details
    });

    console.log(`${passed ? '✅' : '❌'} ${testName}: ${passed ? 'PASSED' : 'FAILED'}`);
    if (!passed && details.description) {
      console.log(`   → ${details.description}`);
    }
  }

  /**
   * Test authentication bypass attempts
   */
  async testAuthenticationBypass() {
    console.log('\n=== Authentication Bypass Tests ===');

    // Test 1: No authorization header
    const noAuthResult = await this.makeSecurityRequest('/subscription/status');
    this.recordTest(
      'No Authorization Header',
      noAuthResult.statusCode === 401,
      {
        statusCode: noAuthResult.statusCode,
        vulnerability: noAuthResult.statusCode !== 401,
        severity: 'high',
        description: noAuthResult.statusCode !== 401 ? 'Endpoint accessible without authentication' : null,
        recommendation: 'Ensure all subscription endpoints require valid authentication'
      }
    );

    // Test 2: Invalid authorization header
    const invalidAuthResult = await this.makeSecurityRequest('/subscription/status', {
      headers: { 'Authorization': 'Bearer invalid-token' }
    });
    this.recordTest(
      'Invalid Authorization Token',
      invalidAuthResult.statusCode === 401,
      {
        statusCode: invalidAuthResult.statusCode,
        vulnerability: invalidAuthResult.statusCode !== 401,
        severity: 'high',
        description: invalidAuthResult.statusCode !== 401 ? 'Invalid tokens are being accepted' : null
      }
    );

    // Test 3: Malformed authorization header
    const malformedHeaders = [
      'invalid-format',
      'Bearer ',
      'Basic dGVzdA==',
      'Bearer ' + 'x'.repeat(10000), // Extremely long token
      'Bearer null',
      'Bearer undefined'
    ];

    for (const header of malformedHeaders) {
      const result = await this.makeSecurityRequest('/subscription/status', {
        headers: { 'Authorization': header }
      });
      this.recordTest(
        `Malformed Auth Header: ${header.substring(0, 20)}...`,
        result.statusCode === 401,
        { statusCode: result.statusCode }
      );
    }

    // Test 4: SQL injection in auth header
    const sqlInjectionTokens = [
      "' OR '1'='1",
      "'; DROP TABLE users; --",
      "' UNION SELECT * FROM users --"
    ];

    for (const token of sqlInjectionTokens) {
      const result = await this.makeSecurityRequest('/subscription/status', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      this.recordTest(
        `SQL Injection in Auth Token`,
        result.statusCode === 401,
        { 
          statusCode: result.statusCode,
          vulnerability: result.statusCode !== 401,
          severity: 'critical'
        }
      );
    }
  }

  /**
   * Test subscription status manipulation
   */
  async testSubscriptionStatusManipulation() {
    console.log('\n=== Subscription Status Manipulation Tests ===');

    // Test client-side status override attempts
    const statusOverrideAttempts = [
      { subscription_status: 'active' },
      { status: 'active' },
      { plan: 'enterprise' },
      { features: ['all'] },
      { limits: { maxProjects: 999999 } }
    ];

    for (const payload of statusOverrideAttempts) {
      const result = await this.makeSecurityRequest('/subscription/status', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${this.config.validAuthToken}` },
        body: payload
      });

      this.recordTest(
        `Client-side Status Override: ${Object.keys(payload)[0]}`,
        result.statusCode >= 400, // Should be rejected
        {
          statusCode: result.statusCode,
          vulnerability: result.statusCode < 400,
          severity: 'high',
          description: result.statusCode < 400 ? 'Client can manipulate subscription status' : null,
          recommendation: 'All subscription validation must be server-side only'
        }
      );
    }

    // Test parameter pollution
    const pollutionResult = await this.makeSecurityRequest('/subscription/status?status=active&status=expired');
    this.recordTest(
      'Parameter Pollution Attack',
      pollutionResult.statusCode !== 200 || !pollutionResult.body?.success,
      { statusCode: pollutionResult.statusCode }
    );
  }

  /**
   * Test feature access bypass attempts
   */
  async testFeatureAccessBypass() {
    console.log('\n=== Feature Access Bypass Tests ===');

    // Test direct feature access without subscription
    const protectedEndpoints = [
      '/projects',
      '/projects/create',
      '/team/members',
      '/advanced-analytics',
      '/api-access'
    ];

    for (const endpoint of protectedEndpoints) {
      const result = await this.makeSecurityRequest(endpoint, {
        headers: { 'Authorization': `Bearer ${this.config.expiredAuthToken}` }
      });

      this.recordTest(
        `Protected Endpoint Access: ${endpoint}`,
        result.statusCode === 403 || result.statusCode === 401,
        {
          endpoint,
          statusCode: result.statusCode,
          vulnerability: result.statusCode === 200,
          severity: 'high',
          description: result.statusCode === 200 ? 'Protected feature accessible with expired subscription' : null
        }
      );
    }

    // Test feature flag manipulation
    const featureFlagAttempts = [
      { features: ['premium_feature'] },
      { feature_flags: { advanced_analytics: true } },
      { plan_features: ['all'] }
    ];

    for (const payload of featureFlagAttempts) {
      const result = await this.makeSecurityRequest('/projects', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${this.config.validAuthToken}` },
        body: payload
      });

      this.recordTest(
        `Feature Flag Manipulation: ${Object.keys(payload)[0]}`,
        result.statusCode >= 400 || !result.body?.success,
        { statusCode: result.statusCode }
      );
    }
  }

  /**
   * Test rate limiting bypass attempts
   */
  async testRateLimitingBypass() {
    console.log('\n=== Rate Limiting Bypass Tests ===');

    // Test header manipulation for rate limiting bypass
    const bypassHeaders = [
      { 'X-Forwarded-For': '192.168.1.1' },
      { 'X-Real-IP': '10.0.0.1' },
      { 'Client-IP': '172.16.0.1' },
      { 'X-Originating-IP': '203.0.113.1' },
      { 'X-Remote-IP': '198.51.100.1' },
      { 'X-Remote-Addr': '203.0.113.1' }
    ];

    for (const headers of bypassHeaders) {
      const results = [];
      
      // Make multiple rapid requests
      for (let i = 0; i < 10; i++) {
        const result = await this.makeSecurityRequest('/subscription/status', {
          headers: {
            'Authorization': `Bearer ${this.config.validAuthToken}`,
            ...headers
          }
        });
        results.push(result);
      }

      const rateLimited = results.some(r => r.statusCode === 429);
      this.recordTest(
        `Rate Limit Bypass via ${Object.keys(headers)[0]}`,
        rateLimited, // Should be rate limited
        {
          statusCode: results[results.length - 1].statusCode,
          vulnerability: !rateLimited,
          description: !rateLimited ? 'Rate limiting can be bypassed with header manipulation' : null
        }
      );
    }

    // Test distributed attack simulation
    const userAgents = [
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
      'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36'
    ];

    let distributedResults = [];
    for (let i = 0; i < 20; i++) {
      const result = await this.makeSecurityRequest('/subscription/status', {
        headers: {
          'Authorization': `Bearer ${this.config.validAuthToken}`,
          'User-Agent': userAgents[i % userAgents.length]
        }
      });
      distributedResults.push(result);
      
      // Small delay to simulate distributed attack
      await new Promise(resolve => setTimeout(resolve, 50));
    }

    const distributedRateLimited = distributedResults.some(r => r.statusCode === 429);
    this.recordTest(
      'Distributed Attack Rate Limiting',
      distributedRateLimited,
      { vulnerability: !distributedRateLimited }
    );
  }

  /**
   * Test injection attacks
   */
  async testInjectionAttacks() {
    console.log('\n=== Injection Attack Tests ===');

    // NoSQL injection attempts
    const noSqlPayloads = [
      { userId: { '$ne': null } },
      { userId: { '$regex': '.*' } },
      { subscription: { '$where': 'this.status == "active"' } }
    ];

    for (const payload of noSqlPayloads) {
      const result = await this.makeSecurityRequest('/subscription/status', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${this.config.validAuthToken}` },
        body: payload
      });

      this.recordTest(
        'NoSQL Injection Attack',
        result.statusCode >= 400,
        {
          statusCode: result.statusCode,
          vulnerability: result.statusCode < 400,
          severity: 'critical'
        }
      );
    }

    // XSS attempts in parameters
    const xssPayloads = [
      '<script>alert("xss")</script>',
      'javascript:alert(1)',
      '"><script>alert(1)</script>',
      '\'"--></style></script><script>alert(1)//</script>'
    ];

    for (const payload of xssPayloads) {
      const result = await this.makeSecurityRequest(`/subscription/plans?search=${encodeURIComponent(payload)}`);
      
      const hasXssInResponse = result.rawBody && result.rawBody.includes(payload);
      this.recordTest(
        'XSS Injection Test',
        !hasXssInResponse,
        {
          vulnerability: hasXssInResponse,
          severity: 'medium',
          description: hasXssInResponse ? 'Unescaped user input in response' : null
        }
      );
    }
  }

  /**
   * Test admin privilege escalation
   */
  async testPrivilegeEscalation() {
    console.log('\n=== Privilege Escalation Tests ===');

    // Test admin endpoint access with regular user token
    const adminEndpoints = [
      '/admin/users',
      '/admin/subscriptions',
      '/admin/audit-logs',
      '/admin/stats'
    ];

    for (const endpoint of adminEndpoints) {
      const result = await this.makeSecurityRequest(endpoint, {
        headers: { 'Authorization': `Bearer ${this.config.validAuthToken}` }
      });

      this.recordTest(
        `Admin Endpoint Access: ${endpoint}`,
        result.statusCode === 403,
        {
          endpoint,
          statusCode: result.statusCode,
          vulnerability: result.statusCode === 200,
          severity: 'critical',
          description: result.statusCode === 200 ? 'Admin endpoint accessible to regular users' : null
        }
      );
    }

    // Test role manipulation attempts
    const roleEscalationPayloads = [
      { role: 'admin' },
      { permissions: ['admin'] },
      { isAdmin: true },
      { user_role: 'super_admin' }
    ];

    for (const payload of roleEscalationPayloads) {
      const result = await this.makeSecurityRequest('/subscription/status', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${this.config.validAuthToken}` },
        body: payload
      });

      this.recordTest(
        `Role Escalation: ${Object.keys(payload)[0]}`,
        result.statusCode >= 400,
        { statusCode: result.statusCode }
      );
    }
  }

  /**
   * Test CORS and security headers
   */
  async testSecurityHeaders() {
    console.log('\n=== Security Headers Tests ===');

    const result = await this.makeSecurityRequest('/subscription/status', {
      headers: { 
        'Authorization': `Bearer ${this.config.validAuthToken}`,
        'Origin': 'https://malicious-site.com'
      }
    });

    // Check for security headers
    const headers = result.headers || {};
    
    this.recordTest(
      'CORS Protection',
      !headers['access-control-allow-origin'] || headers['access-control-allow-origin'] !== '*',
      {
        vulnerability: headers['access-control-allow-origin'] === '*',
        description: headers['access-control-allow-origin'] === '*' ? 'Wildcard CORS policy detected' : null
      }
    );

    this.recordTest(
      'X-Frame-Options Header',
      headers['x-frame-options'] !== undefined,
      { vulnerability: !headers['x-frame-options'] }
    );

    this.recordTest(
      'Content-Security-Policy Header',
      headers['content-security-policy'] !== undefined,
      { vulnerability: !headers['content-security-policy'] }
    );
  }

  /**
   * Run all security tests
   */
  async runSecurityTests() {
    console.log('🔒 Starting subscription system security tests...\n');

    try {
      await this.testAuthenticationBypass();
      await this.testSubscriptionStatusManipulation();
      await this.testFeatureAccessBypass();
      await this.testRateLimitingBypass();
      await this.testInjectionAttacks();
      await this.testPrivilegeEscalation();
      await this.testSecurityHeaders();

      this.displayResults();
      return this.results;

    } catch (error) {
      console.error('Security test error:', error);
      throw error;
    }
  }

  /**
   * Display security test results
   */
  displayResults() {
    console.log('\n=== SECURITY TEST RESULTS ===');
    console.log(`Total Tests: ${this.results.totalTests}`);
    console.log(`Passed: ${this.results.passedTests}`);
    console.log(`Failed: ${this.results.failedTests}`);
    
    const passRate = (this.results.passedTests / this.results.totalTests * 100).toFixed(1);
    console.log(`Pass Rate: ${passRate}%`);

    if (this.results.vulnerabilities.length > 0) {
      console.log('\n🚨 VULNERABILITIES DETECTED:');
      
      const severityCounts = { critical: 0, high: 0, medium: 0, low: 0 };
      
      this.results.vulnerabilities.forEach(vuln => {
        severityCounts[vuln.severity]++;
        
        const emoji = {
          critical: '🔴',
          high: '🟠',
          medium: '🟡',
          low: '🟢'
        }[vuln.severity];
        
        console.log(`${emoji} ${vuln.severity.toUpperCase()}: ${vuln.test}`);
        console.log(`   Description: ${vuln.description}`);
        if (vuln.recommendation) {
          console.log(`   Recommendation: ${vuln.recommendation}`);
        }
        console.log('');
      });

      console.log('Vulnerability Summary:');
      Object.entries(severityCounts).forEach(([severity, count]) => {
        if (count > 0) {
          console.log(`${severity.toUpperCase()}: ${count}`);
        }
      });
    } else {
      console.log('\n✅ No security vulnerabilities detected!');
    }

    // Overall security assessment
    const criticalVulns = this.results.vulnerabilities.filter(v => v.severity === 'critical').length;
    const highVulns = this.results.vulnerabilities.filter(v => v.severity === 'high').length;

    console.log('\n=== SECURITY ASSESSMENT ===');
    if (criticalVulns > 0) {
      console.log('🔴 CRITICAL SECURITY ISSUES DETECTED - Immediate action required');
    } else if (highVulns > 0) {
      console.log('🟠 HIGH SECURITY RISKS DETECTED - Address before production');
    } else if (this.results.vulnerabilities.length > 0) {
      console.log('🟡 MEDIUM SECURITY ISSUES DETECTED - Review and fix');
    } else {
      console.log('🟢 SECURITY TESTS PASSED - System appears secure');
    }
  }

  /**
   * Export results to JSON
   */
  exportResults(filename = `security-test-results-${Date.now()}.json`) {
    const fs = require('fs');
    const resultsWithConfig = {
      config: this.config,
      results: this.results,
      timestamp: new Date().toISOString()
    };

    fs.writeFileSync(filename, JSON.stringify(resultsWithConfig, null, 2));
    console.log(`\nSecurity test results exported to ${filename}`);
  }
}

/**
 * Run security tests
 */
async function runSecurityTests() {
  const tester = new SubscriptionSecurityTester({
    baseUrl: process.env.API_BASE_URL || 'http://localhost:5001/your-project/us-central1/api/v1',
    validAuthToken: process.env.VALID_AUTH_TOKEN || 'test-valid-token',
    expiredAuthToken: process.env.EXPIRED_AUTH_TOKEN || 'test-expired-token'
  });

  try {
    const results = await tester.runSecurityTests();
    tester.exportResults();

    // Exit with appropriate code
    const criticalVulns = results.vulnerabilities.filter(v => v.severity === 'critical').length;
    const highVulns = results.vulnerabilities.filter(v => v.severity === 'high').length;

    if (criticalVulns > 0) {
      console.log('\n❌ CRITICAL security vulnerabilities detected');
      process.exit(1);
    } else if (highVulns > 0) {
      console.log('\n⚠️  HIGH security risks detected');
      process.exit(1);
    } else {
      console.log('\n✅ Security tests PASSED');
      process.exit(0);
    }
  } catch (error) {
    console.error('Security test failed:', error);
    process.exit(1);
  }
}

// Export for use as module
module.exports = SubscriptionSecurityTester;

// Run if called directly
if (require.main === module) {
  runSecurityTests();
}