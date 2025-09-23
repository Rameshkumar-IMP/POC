/**
 * API Service Layer
 * 
 * This module provides a centralized service layer for API operations,
 * including request/response interceptors, error handling, and data transformation.
 */

import { ApiResponse, ApiError } from '../hooks/useApi';

// Configuration interface
export interface ApiConfig {
  baseUrl: string;
  timeout: number;
  defaultHeaders: Record<string, string>;
  retryAttempts: number;
  retryDelay: number;
}

// Request interceptor type
export type RequestInterceptor = (config: RequestConfig) => RequestConfig | Promise<RequestConfig>;

// Response interceptor type
export type ResponseInterceptor = (response: Response) => Response | Promise<Response>;

// Error interceptor type
export type ErrorInterceptor = (error: ApiError) => ApiError | Promise<ApiError>;

// Request configuration
export interface RequestConfig {
  url: string;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  headers?: Record<string, string>;
  body?: any;
  timeout?: number;
  retry?: boolean;
}

/**
 * Centralized API Service Class
 * 
 * Provides a unified interface for making HTTP requests with built-in
 * error handling, retry logic, and request/response interceptors.
 * 
 * @example
 * ```typescript
 * const apiService = new ApiService({
 *   baseUrl: 'https://api.example.com',
 *   timeout: 10000,
 *   defaultHeaders: {
 *     'Content-Type': 'application/json'
 *   }
 * });
 * 
 * // Add interceptors
 * apiService.addRequestInterceptor((config) => {
 *   config.headers.Authorization = `Bearer ${getToken()}`;
 *   return config;
 * });
 * 
 * // Make requests
 * const users = await apiService.get<User[]>('/users');
 * const newUser = await apiService.post<User>('/users', userData);
 * ```
 */
export class ApiService {
  private config: ApiConfig;
  private requestInterceptors: RequestInterceptor[] = [];
  private responseInterceptors: ResponseInterceptor[] = [];
  private errorInterceptors: ErrorInterceptor[] = [];

  constructor(config: Partial<ApiConfig> = {}) {
    this.config = {
      baseUrl: config.baseUrl || '',
      timeout: config.timeout || 10000,
      defaultHeaders: {
        'Content-Type': 'application/json',
        ...config.defaultHeaders
      },
      retryAttempts: config.retryAttempts || 3,
      retryDelay: config.retryDelay || 1000
    };
  }

  /**
   * Add a request interceptor
   * 
   * @param interceptor - Function to intercept and modify requests
   * @returns Function to remove the interceptor
   */
  addRequestInterceptor(interceptor: RequestInterceptor): () => void {
    this.requestInterceptors.push(interceptor);
    return () => {
      const index = this.requestInterceptors.indexOf(interceptor);
      if (index > -1) {
        this.requestInterceptors.splice(index, 1);
      }
    };
  }

  /**
   * Add a response interceptor
   * 
   * @param interceptor - Function to intercept and modify responses
   * @returns Function to remove the interceptor
   */
  addResponseInterceptor(interceptor: ResponseInterceptor): () => void {
    this.responseInterceptors.push(interceptor);
    return () => {
      const index = this.responseInterceptors.indexOf(interceptor);
      if (index > -1) {
        this.responseInterceptors.splice(index, 1);
      }
    };
  }

  /**
   * Add an error interceptor
   * 
   * @param interceptor - Function to intercept and modify errors
   * @returns Function to remove the interceptor
   */
  addErrorInterceptor(interceptor: ErrorInterceptor): () => void {
    this.errorInterceptors.push(interceptor);
    return () => {
      const index = this.errorInterceptors.indexOf(interceptor);
      if (index > -1) {
        this.errorInterceptors.splice(index, 1);
      }
    };
  }

  /**
   * Apply request interceptors
   * 
   * @param config - Request configuration
   * @returns Modified request configuration
   */
  private async applyRequestInterceptors(config: RequestConfig): Promise<RequestConfig> {
    let modifiedConfig = { ...config };

    for (const interceptor of this.requestInterceptors) {
      modifiedConfig = await interceptor(modifiedConfig);
    }

    return modifiedConfig;
  }

  /**
   * Apply response interceptors
   * 
   * @param response - Response object
   * @returns Modified response object
   */
  private async applyResponseInterceptors(response: Response): Promise<Response> {
    let modifiedResponse = response;

    for (const interceptor of this.responseInterceptors) {
      modifiedResponse = await interceptor(modifiedResponse);
    }

    return modifiedResponse;
  }

  /**
   * Apply error interceptors
   * 
   * @param error - Error object
   * @returns Modified error object
   */
  private async applyErrorInterceptors(error: ApiError): Promise<ApiError> {
    let modifiedError = error;

    for (const interceptor of this.errorInterceptors) {
      modifiedError = await interceptor(modifiedError);
    }

    return modifiedError;
  }

  /**
   * Make an HTTP request
   * 
   * @param config - Request configuration
   * @returns Promise resolving to API response
   */
  private async makeRequest<T>(config: RequestConfig): Promise<ApiResponse<T>> {
    // Apply request interceptors
    const modifiedConfig = await this.applyRequestInterceptors(config);

    // Build full URL
    const url = modifiedConfig.url.startsWith('http') 
      ? modifiedConfig.url 
      : `${this.config.baseUrl}${modifiedConfig.url}`;

    // Create abort controller for timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), modifiedConfig.timeout || this.config.timeout);

    let lastError: ApiError | null = null;
    const maxAttempts = modifiedConfig.retry !== false ? this.config.retryAttempts : 1;

    // Retry logic
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        const response = await fetch(url, {
          method: modifiedConfig.method,
          headers: {
            ...this.config.defaultHeaders,
            ...modifiedConfig.headers
          },
          body: modifiedConfig.body ? JSON.stringify(modifiedConfig.body) : undefined,
          signal: controller.signal
        });

        clearTimeout(timeoutId);

        // Apply response interceptors
        const modifiedResponse = await this.applyResponseInterceptors(response);

        if (!modifiedResponse.ok) {
          throw new Error(`HTTP ${modifiedResponse.status}: ${modifiedResponse.statusText}`);
        }

        const result: ApiResponse<T> = await modifiedResponse.json();

        if (!result.success) {
          throw new Error(result.message || 'API request failed');
        }

        return result;

      } catch (error: any) {
        lastError = {
          message: error.message || 'An error occurred',
          status: error.status,
          code: error.code,
          details: error
        };

        // Don't retry on abort or client errors (4xx)
        if (error.name === 'AbortError' || (error.status >= 400 && error.status < 500)) {
          break;
        }

        // Wait before retry (except on last attempt)
        if (attempt < maxAttempts - 1) {
          await new Promise(resolve => setTimeout(resolve, this.config.retryDelay));
        }
      }
    }

    // Apply error interceptors
    const finalError = await this.applyErrorInterceptors(lastError!);
    throw finalError;
  }

  /**
   * Make a GET request
   * 
   * @param url - Request URL
   * @param config - Additional request configuration
   * @returns Promise resolving to API response
   */
  async get<T>(url: string, config: Partial<RequestConfig> = {}): Promise<ApiResponse<T>> {
    return this.makeRequest<T>({
      url,
      method: 'GET',
      ...config
    });
  }

  /**
   * Make a POST request
   * 
   * @param url - Request URL
   * @param data - Request body data
   * @param config - Additional request configuration
   * @returns Promise resolving to API response
   */
  async post<T>(url: string, data?: any, config: Partial<RequestConfig> = {}): Promise<ApiResponse<T>> {
    return this.makeRequest<T>({
      url,
      method: 'POST',
      body: data,
      ...config
    });
  }

  /**
   * Make a PUT request
   * 
   * @param url - Request URL
   * @param data - Request body data
   * @param config - Additional request configuration
   * @returns Promise resolving to API response
   */
  async put<T>(url: string, data?: any, config: Partial<RequestConfig> = {}): Promise<ApiResponse<T>> {
    return this.makeRequest<T>({
      url,
      method: 'PUT',
      body: data,
      ...config
    });
  }

  /**
   * Make a PATCH request
   * 
   * @param url - Request URL
   * @param data - Request body data
   * @param config - Additional request configuration
   * @returns Promise resolving to API response
   */
  async patch<T>(url: string, data?: any, config: Partial<RequestConfig> = {}): Promise<ApiResponse<T>> {
    return this.makeRequest<T>({
      url,
      method: 'PATCH',
      body: data,
      ...config
    });
  }

  /**
   * Make a DELETE request
   * 
   * @param url - Request URL
   * @param config - Additional request configuration
   * @returns Promise resolving to API response
   */
  async delete<T>(url: string, config: Partial<RequestConfig> = {}): Promise<ApiResponse<T>> {
    return this.makeRequest<T>({
      url,
      method: 'DELETE',
      ...config
    });
  }

  /**
   * Upload a file
   * 
   * @param url - Upload URL
   * @param file - File to upload
   * @param config - Additional request configuration
   * @returns Promise resolving to upload response
   */
  async uploadFile<T>(url: string, file: File, config: Partial<RequestConfig> = {}): Promise<ApiResponse<T>> {
    const formData = new FormData();
    formData.append('file', file);

    return this.makeRequest<T>({
      url,
      method: 'POST',
      body: formData,
      headers: {
        // Don't set Content-Type for FormData, let browser set it with boundary
        ...config.headers
      },
      ...config
    });
  }

  /**
   * Download a file
   * 
   * @param url - Download URL
   * @param filename - Optional filename for download
   * @param config - Additional request configuration
   * @returns Promise resolving to blob
   */
  async downloadFile(url: string, filename?: string, config: Partial<RequestConfig> = {}): Promise<Blob> {
    const response = await this.makeRequest<Blob>({
      url,
      method: 'GET',
      ...config
    });

    const blob = new Blob([response.data as any]);
    
    if (filename) {
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(link.href);
    }

    return blob;
  }
}

/**
 * User Service
 * 
 * Service class for user-related API operations.
 * 
 * @example
 * ```typescript
 * const userService = new UserService(apiService);
 * 
 * const users = await userService.getAllUsers();
 * const user = await userService.getUserById('123');
 * const newUser = await userService.createUser(userData);
 * ```
 */
export class UserService {
  constructor(private apiService: ApiService) {}

  /**
   * Get all users with pagination
   * 
   * @param page - Page number
   * @param limit - Items per page
   * @returns Promise resolving to paginated users
   */
  async getAllUsers(page: number = 1, limit: number = 10): Promise<ApiResponse<{
    users: any[];
    total: number;
    page: number;
    limit: number;
  }>> {
    return this.apiService.get(`/users?page=${page}&limit=${limit}`);
  }

  /**
   * Get user by ID
   * 
   * @param id - User ID
   * @returns Promise resolving to user data
   */
  async getUserById(id: string): Promise<ApiResponse<any>> {
    return this.apiService.get(`/users/${id}`);
  }

  /**
   * Create a new user
   * 
   * @param userData - User data
   * @returns Promise resolving to created user
   */
  async createUser(userData: any): Promise<ApiResponse<any>> {
    return this.apiService.post('/users', userData);
  }

  /**
   * Update user
   * 
   * @param id - User ID
   * @param userData - Updated user data
   * @returns Promise resolving to updated user
   */
  async updateUser(id: string, userData: any): Promise<ApiResponse<any>> {
    return this.apiService.put(`/users/${id}`, userData);
  }

  /**
   * Delete user
   * 
   * @param id - User ID
   * @returns Promise resolving to deletion result
   */
  async deleteUser(id: string): Promise<ApiResponse<any>> {
    return this.apiService.delete(`/users/${id}`);
  }

  /**
   * Search users
   * 
   * @param query - Search query
   * @param filters - Additional filters
   * @returns Promise resolving to search results
   */
  async searchUsers(query: string, filters: Record<string, any> = {}): Promise<ApiResponse<any[]>> {
    const params = new URLSearchParams({ q: query, ...filters });
    return this.apiService.get(`/users/search?${params}`);
  }
}

/**
 * Task Service
 * 
 * Service class for task-related API operations.
 */
export class TaskService {
  constructor(private apiService: ApiService) {}

  /**
   * Get all tasks for current user
   * 
   * @param filters - Optional filters
   * @returns Promise resolving to tasks
   */
  async getTasks(filters: {
    status?: string;
    priority?: string;
    page?: number;
    limit?: number;
  } = {}): Promise<ApiResponse<{
    tasks: any[];
    total: number;
    page: number;
    limit: number;
  }>> {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined) {
        params.append(key, value.toString());
      }
    });
    
    return this.apiService.get(`/tasks?${params}`);
  }

  /**
   * Get task by ID
   * 
   * @param id - Task ID
   * @returns Promise resolving to task data
   */
  async getTaskById(id: string): Promise<ApiResponse<any>> {
    return this.apiService.get(`/tasks/${id}`);
  }

  /**
   * Create a new task
   * 
   * @param taskData - Task data
   * @returns Promise resolving to created task
   */
  async createTask(taskData: any): Promise<ApiResponse<any>> {
    return this.apiService.post('/tasks', taskData);
  }

  /**
   * Update task
   * 
   * @param id - Task ID
   * @param taskData - Updated task data
   * @returns Promise resolving to updated task
   */
  async updateTask(id: string, taskData: any): Promise<ApiResponse<any>> {
    return this.apiService.put(`/tasks/${id}`, taskData);
  }

  /**
   * Delete task
   * 
   * @param id - Task ID
   * @returns Promise resolving to deletion result
   */
  async deleteTask(id: string): Promise<ApiResponse<any>> {
    return this.apiService.delete(`/tasks/${id}`);
  }

  /**
   * Mark task as completed
   * 
   * @param id - Task ID
   * @returns Promise resolving to updated task
   */
  async completeTask(id: string): Promise<ApiResponse<any>> {
    return this.apiService.patch(`/tasks/${id}`, { status: 'completed' });
  }
}

// Default API service instance
export const defaultApiService = new ApiService({
  baseUrl: process.env.REACT_APP_API_URL || 'http://localhost:8000',
  timeout: 10000,
  defaultHeaders: {
    'Content-Type': 'application/json'
  }
});

// Default service instances
export const userService = new UserService(defaultApiService);
export const taskService = new TaskService(defaultApiService);