import { auth } from '../lib/firebase';

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  currentCount?: number;
  limit?: number;
}

export class SubscriptionApiService {
  private static async getAuthToken(): Promise<string> {
    const user = auth.currentUser;
    if (!user) {
      throw new Error('User not authenticated');
    }
    return await user.getIdToken();
  }

  private static async apiRequest<T>(
    endpoint: string, 
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    try {
      const token = await this.getAuthToken();
      
      const response = await fetch(`/api/v1${endpoint}`, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
          ...options.headers
        }
      });

      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'API request failed');
      }

      return data;
    } catch (error) {
      console.error('API request error:', error);
      throw error;
    }
  }

  // Project Management
  static async getProjects() {
    return this.apiRequest('/projects');
  }

  static async createProject(projectData: {
    name: string;
    description?: string;
    settings?: any;
  }) {
    return this.apiRequest('/projects', {
      method: 'POST',
      body: JSON.stringify(projectData)
    });
  }

  static async getProject(projectId: string) {
    return this.apiRequest(`/projects/${projectId}`);
  }

  static async updateProject(projectId: string, updates: any) {
    return this.apiRequest(`/projects/${projectId}`, {
      method: 'PUT',
      body: JSON.stringify(updates)
    });
  }

  static async deleteProject(projectId: string) {
    return this.apiRequest(`/projects/${projectId}`, {
      method: 'DELETE'
    });
  }

  // Team Management
  static async getTeamMembers() {
    return this.apiRequest('/team/members');
  }

  static async inviteTeamMember(email: string, role: string) {
    return this.apiRequest('/team/members', {
      method: 'POST',
      body: JSON.stringify({ email, role })
    });
  }

  static async removeTeamMember(memberId: string) {
    return this.apiRequest(`/team/members/${memberId}`, {
      method: 'DELETE'
    });
  }

  // Feature Access
  static async accessAdvancedFeature(projectId: string, featureName: string) {
    return this.apiRequest(`/projects/${projectId}/advanced-features`, {
      method: 'POST',
      body: JSON.stringify({ feature: featureName })
    });
  }

  // Storage Management
  static async uploadFile(file: File, metadata?: any) {
    const formData = new FormData();
    formData.append('file', file);
    if (metadata) {
      formData.append('metadata', JSON.stringify(metadata));
    }

    const token = await this.getAuthToken();
    
    const response = await fetch('/api/v1/storage/upload', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`
      },
      body: formData
    });

    return response.json();
  }

  static async getStorageUsage() {
    return this.apiRequest('/storage/usage');
  }

  // Subscription Status Check
  static async checkSubscriptionStatus() {
    return this.apiRequest('/subscription/status');
  }

  static async getSubscriptionLimits() {
    return this.apiRequest('/subscription/limits');
  }

  // Error handling helper
  static isQuotaError(error: any): boolean {
    return error.message?.includes('limit') || 
           error.message?.includes('quota') ||
           error.message?.includes('upgrade');
  }

  static isFeatureError(error: any): boolean {
    return error.message?.includes('Feature') || 
           error.message?.includes('not available');
  }

  static isSubscriptionError(error: any): boolean {
    return error.message?.includes('subscription') || 
           error.message?.includes('expired') ||
           error.message?.includes('inactive');
  }
}