import { collection, addDoc, Timestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';

export interface PerformanceMetric {
  operation: string;
  duration: number;
  timestamp: Date;
  userId?: string;
  metadata?: {
    endpoint?: string;
    planId?: string;
    subscriptionStatus?: string;
    errorOccurred?: boolean;
    errorMessage?: string;
    responseSize?: number;
    cacheHit?: boolean;
    [key: string]: any;
  };
}

export interface PerformanceBenchmark {
  operation: string;
  p50: number;
  p95: number;
  p99: number;
  averageResponseTime: number;
  errorRate: number;
  throughput: number;
  sampleSize: number;
  timeWindow: string;
  timestamp: Date;
}

export class PerformanceMonitor {
  private static readonly METRICS_COLLECTION = 'performance_metrics';
  private static readonly BENCHMARKS_COLLECTION = 'performance_benchmarks';
  private static instance: PerformanceMonitor;
  private metricsBuffer: PerformanceMetric[] = [];
  private bufferSize = 100;
  private flushInterval = 30000; // 30 seconds
  private isEnabled = true;

  private constructor() {
    this.setupFlushTimer();
  }

  static getInstance(): PerformanceMonitor {
    if (!this.instance) {
      this.instance = new PerformanceMonitor();
    }
    return this.instance;
  }

  /**
   * Enable or disable performance monitoring
   */
  setEnabled(enabled: boolean): void {
    this.isEnabled = enabled;
  }

  /**
   * Record a performance metric
   */
  recordMetric(metric: Omit<PerformanceMetric, 'timestamp'>): void {
    if (!this.isEnabled) return;

    const fullMetric: PerformanceMetric = {
      ...metric,
      timestamp: new Date()
    };

    this.metricsBuffer.push(fullMetric);

    // Console logging for development
    if (process.env.NODE_ENV === 'development') {
      console.log(`⏱️ ${metric.operation}: ${metric.duration}ms`, metric.metadata);
    }

    // Flush if buffer is full
    if (this.metricsBuffer.length >= this.bufferSize) {
      this.flushMetrics();
    }
  }

  /**
   * Time a function execution and record performance
   */
  async timeOperation<T>(
    operation: string,
    fn: () => Promise<T>,
    metadata?: any
  ): Promise<T> {
    const startTime = performance.now();
    let error: Error | null = null;

    try {
      const result = await fn();
      const duration = performance.now() - startTime;

      this.recordMetric({
        operation,
        duration,
        metadata: {
          ...metadata,
          errorOccurred: false
        }
      });

      return result;
    } catch (err) {
      error = err as Error;
      const duration = performance.now() - startTime;

      this.recordMetric({
        operation,
        duration,
        metadata: {
          ...metadata,
          errorOccurred: true,
          errorMessage: error.message
        }
      });

      throw error;
    }
  }

  /**
   * Time a synchronous operation
   */
  timeOperationSync<T>(
    operation: string,
    fn: () => T,
    metadata?: any
  ): T {
    const startTime = performance.now();
    let error: Error | null = null;

    try {
      const result = fn();
      const duration = performance.now() - startTime;

      this.recordMetric({
        operation,
        duration,
        metadata: {
          ...metadata,
          errorOccurred: false
        }
      });

      return result;
    } catch (err) {
      error = err as Error;
      const duration = performance.now() - startTime;

      this.recordMetric({
        operation,
        duration,
        metadata: {
          ...metadata,
          errorOccurred: true,
          errorMessage: error.message
        }
      });

      throw error;
    }
  }

  /**
   * Create a performance timer
   */
  createTimer(operation: string, metadata?: any): PerformanceTimer {
    return new PerformanceTimer(operation, this, metadata);
  }

  /**
   * Flush metrics buffer to Firebase
   */
  private async flushMetrics(): Promise<void> {
    if (this.metricsBuffer.length === 0) return;

    try {
      const metricsToFlush = [...this.metricsBuffer];
      this.metricsBuffer = [];

      // Batch write to Firebase
      const promises = metricsToFlush.map(metric => 
        addDoc(collection(db, this.METRICS_COLLECTION), {
          ...metric,
          timestamp: Timestamp.fromDate(metric.timestamp)
        })
      );

      await Promise.all(promises);
      
      console.log(`Flushed ${metricsToFlush.length} performance metrics to Firebase`);
    } catch (error) {
      console.error('Error flushing performance metrics:', error);
      // Re-add metrics to buffer if flush failed
      this.metricsBuffer.unshift(...this.metricsBuffer);
    }
  }

  /**
   * Setup automatic flushing
   */
  private setupFlushTimer(): void {
    setInterval(() => {
      this.flushMetrics();
    }, this.flushInterval);

    // Flush on page unload
    if (typeof window !== 'undefined') {
      window.addEventListener('beforeunload', () => {
        this.flushMetrics();
      });
    }
  }

  /**
   * Calculate performance benchmarks
   */
  calculateBenchmarks(metrics: PerformanceMetric[]): Map<string, PerformanceBenchmark> {
    const benchmarks = new Map<string, PerformanceBenchmark>();
    const operationMetrics = new Map<string, PerformanceMetric[]>();

    // Group metrics by operation
    metrics.forEach(metric => {
      if (!operationMetrics.has(metric.operation)) {
        operationMetrics.set(metric.operation, []);
      }
      operationMetrics.get(metric.operation)!.push(metric);
    });

    // Calculate benchmarks for each operation
    operationMetrics.forEach((operationData, operation) => {
      const durations = operationData.map(m => m.duration).sort((a, b) => a - b);
      const errors = operationData.filter(m => m.metadata?.errorOccurred).length;

      const benchmark: PerformanceBenchmark = {
        operation,
        p50: this.calculatePercentile(durations, 50),
        p95: this.calculatePercentile(durations, 95),
        p99: this.calculatePercentile(durations, 99),
        averageResponseTime: durations.reduce((sum, d) => sum + d, 0) / durations.length,
        errorRate: (errors / operationData.length) * 100,
        throughput: operationData.length / ((Date.now() - operationData[0].timestamp.getTime()) / 1000),
        sampleSize: operationData.length,
        timeWindow: '24h', // This would be configurable
        timestamp: new Date()
      };

      benchmarks.set(operation, benchmark);
    });

    return benchmarks;
  }

  /**
   * Calculate percentile from sorted array
   */
  private calculatePercentile(sortedArray: number[], percentile: number): number {
    const index = Math.ceil((percentile / 100) * sortedArray.length) - 1;
    return sortedArray[Math.max(0, index)] || 0;
  }

  /**
   * Get current performance status
   */
  getPerformanceStatus(): {
    bufferSize: number;
    isEnabled: boolean;
    lastFlush?: Date;
  } {
    return {
      bufferSize: this.metricsBuffer.length,
      isEnabled: this.isEnabled
    };
  }

  /**
   * Force flush metrics (for testing/debugging)
   */
  async forceFlush(): Promise<void> {
    await this.flushMetrics();
  }
}

export class PerformanceTimer {
  private startTime: number;
  private operation: string;
  private monitor: PerformanceMonitor;
  private metadata?: any;

  constructor(operation: string, monitor: PerformanceMonitor, metadata?: any) {
    this.operation = operation;
    this.monitor = monitor;
    this.metadata = metadata;
    this.startTime = performance.now();
  }

  /**
   * Stop the timer and record the metric
   */
  stop(additionalMetadata?: any): number {
    const duration = performance.now() - this.startTime;
    
    this.monitor.recordMetric({
      operation: this.operation,
      duration,
      metadata: {
        ...this.metadata,
        ...additionalMetadata
      }
    });

    return duration;
  }

  /**
   * Stop the timer with error information
   */
  stopWithError(error: Error, additionalMetadata?: any): number {
    const duration = performance.now() - this.startTime;
    
    this.monitor.recordMetric({
      operation: this.operation,
      duration,
      metadata: {
        ...this.metadata,
        ...additionalMetadata,
        errorOccurred: true,
        errorMessage: error.message
      }
    });

    return duration;
  }
}

/**
 * Subscription-specific performance monitoring utilities
 */
export class SubscriptionPerformanceMonitor {
  private static monitor = PerformanceMonitor.getInstance();

  /**
   * Monitor subscription status check performance
   */
  static async monitorStatusCheck<T>(
    userId: string,
    fn: () => Promise<T>
  ): Promise<T> {
    return this.monitor.timeOperation(
      'subscription:status_check',
      fn,
      { userId, endpoint: '/subscription/status' }
    );
  }

  /**
   * Monitor plan fetching performance
   */
  static async monitorPlanFetch<T>(
    planId: string,
    fn: () => Promise<T>
  ): Promise<T> {
    return this.monitor.timeOperation(
      'subscription:plan_fetch',
      fn,
      { planId, endpoint: '/subscription/plans' }
    );
  }

  /**
   * Monitor feature access check performance
   */
  static async monitorFeatureCheck<T>(
    feature: string,
    userId: string,
    fn: () => Promise<T>
  ): Promise<T> {
    return this.monitor.timeOperation(
      'subscription:feature_check',
      fn,
      { feature, userId }
    );
  }

  /**
   * Monitor admin operations performance
   */
  static async monitorAdminOperation<T>(
    operation: string,
    targetUserId: string,
    fn: () => Promise<T>
  ): Promise<T> {
    return this.monitor.timeOperation(
      `subscription:admin_${operation}`,
      fn,
      { targetUserId, adminOperation: operation }
    );
  }

  /**
   * Monitor subscription update performance
   */
  static async monitorSubscriptionUpdate<T>(
    userId: string,
    updateType: string,
    fn: () => Promise<T>
  ): Promise<T> {
    return this.monitor.timeOperation(
      'subscription:update',
      fn,
      { userId, updateType, endpoint: '/subscription/update' }
    );
  }

  /**
   * Create performance alert thresholds
   */
  static createAlertThresholds() {
    return {
      'subscription:status_check': {
        p95Threshold: 200, // 200ms for 95th percentile
        errorRateThreshold: 1, // 1% error rate
        throughputMinimum: 100 // requests per second
      },
      'subscription:plan_fetch': {
        p95Threshold: 500,
        errorRateThreshold: 0.5,
        throughputMinimum: 50
      },
      'subscription:feature_check': {
        p95Threshold: 100,
        errorRateThreshold: 0.1,
        throughputMinimum: 200
      },
      'subscription:update': {
        p95Threshold: 1000,
        errorRateThreshold: 2,
        throughputMinimum: 10
      }
    };
  }

  /**
   * Check if performance metrics meet SLA requirements
   */
  static checkSLACompliance(benchmarks: Map<string, PerformanceBenchmark>): {
    compliant: boolean;
    violations: Array<{
      operation: string;
      metric: string;
      actual: number;
      threshold: number;
    }>;
  } {
    const thresholds = this.createAlertThresholds();
    const violations: Array<{
      operation: string;
      metric: string;
      actual: number;
      threshold: number;
    }> = [];

    benchmarks.forEach((benchmark, operation) => {
      const threshold = thresholds[operation as keyof typeof thresholds];
      if (!threshold) return;

      if (benchmark.p95 > threshold.p95Threshold) {
        violations.push({
          operation,
          metric: 'p95ResponseTime',
          actual: benchmark.p95,
          threshold: threshold.p95Threshold
        });
      }

      if (benchmark.errorRate > threshold.errorRateThreshold) {
        violations.push({
          operation,
          metric: 'errorRate',
          actual: benchmark.errorRate,
          threshold: threshold.errorRateThreshold
        });
      }

      if (benchmark.throughput < threshold.throughputMinimum) {
        violations.push({
          operation,
          metric: 'throughput',
          actual: benchmark.throughput,
          threshold: threshold.throughputMinimum
        });
      }
    });

    return {
      compliant: violations.length === 0,
      violations
    };
  }
}

// Export singleton instance
export const performanceMonitor = PerformanceMonitor.getInstance();