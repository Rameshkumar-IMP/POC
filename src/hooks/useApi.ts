/**
 * Custom React Hooks for API Operations
 * 
 * This module provides reusable hooks for common API operations including
 * data fetching, caching, error handling, and state management.
 */

import { useState, useEffect, useCallback, useRef, useMemo } from 'react';

// Type definitions
export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  timestamp: string;
}

export interface ApiError {
  message: string;
  status?: number;
  code?: string;
  details?: any;
}

export interface UseApiOptions {
  /** Whether to fetch data immediately on mount */
  immediate?: boolean;
  /** Cache duration in milliseconds */
  cacheTime?: number;
  /** Retry configuration */
  retry?: {
    attempts: number;
    delay: number;
  };
  /** Request timeout in milliseconds */
  timeout?: number;
  /** Custom headers */
  headers?: Record<string, string>;
  /** Transform function for response data */
  transform?: (data: any) => any;
}

export interface UseApiState<T> {
  data: T | null;
  loading: boolean;
  error: ApiError | null;
  refetch: () => Promise<void>;
  mutate: (data: T) => void;
  reset: () => void;
}

/**
 * Custom hook for API data fetching with caching and error handling
 * 
 * @param url - API endpoint URL
 * @param options - Configuration options
 * @returns API state and control functions
 * 
 * @example
 * ```tsx
 * const { data, loading, error, refetch } = useApi<User[]>('/api/users', {
 *   immediate: true,
 *   cacheTime: 300000, // 5 minutes
 *   retry: { attempts: 3, delay: 1000 }
 * });
 * 
 * if (loading) return <div>Loading...</div>;
 * if (error) return <div>Error: {error.message}</div>;
 * return <div>{data?.map(user => <div key={user.id}>{user.name}</div>)}</div>;
 * ```
 */
export function useApi<T>(
  url: string,
  options: UseApiOptions = {}
): UseApiState<T> {
  const {
    immediate = true,
    cacheTime = 300000, // 5 minutes
    retry = { attempts: 3, delay: 1000 },
    timeout = 10000,
    headers = {},
    transform
  } = options;

  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  
  const cacheRef = useRef<Map<string, { data: T; timestamp: number }>>(new Map());
  const abortControllerRef = useRef<AbortController | null>(null);

  // Generate cache key
  const cacheKey = useMemo(() => {
    return `${url}:${JSON.stringify(headers)}`;
  }, [url, headers]);

  // Check if cached data is still valid
  const getCachedData = useCallback((): T | null => {
    const cached = cacheRef.current.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < cacheTime) {
      return cached.data;
    }
    return null;
  }, [cacheKey, cacheTime]);

  // Fetch data from API
  const fetchData = useCallback(async (): Promise<void> => {
    // Check cache first
    const cachedData = getCachedData();
    if (cachedData) {
      setData(cachedData);
      return;
    }

    setLoading(true);
    setError(null);

    // Cancel previous request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    // Create new abort controller
    abortControllerRef.current = new AbortController();

    let lastError: ApiError | null = null;

    // Retry logic
    for (let attempt = 0; attempt <= retry.attempts; attempt++) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), timeout);

        const response = await fetch(url, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            ...headers
          },
          signal: controller.signal
        });

        clearTimeout(timeoutId);

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        const result: ApiResponse<T> = await response.json();

        if (!result.success) {
          throw new Error(result.message || 'API request failed');
        }

        const transformedData = transform ? transform(result.data) : result.data;
        
        setData(transformedData);
        
        // Cache the result
        cacheRef.current.set(cacheKey, {
          data: transformedData,
          timestamp: Date.now()
        });

        return; // Success, exit retry loop

      } catch (err: any) {
        lastError = {
          message: err.message || 'An error occurred',
          status: err.status,
          code: err.code,
          details: err
        };

        // Don't retry on abort or client errors (4xx)
        if (err.name === 'AbortError' || (err.status >= 400 && err.status < 500)) {
          break;
        }

        // Wait before retry (except on last attempt)
        if (attempt < retry.attempts) {
          await new Promise(resolve => setTimeout(resolve, retry.delay));
        }
      }
    }

    setError(lastError);
  }, [url, headers, timeout, retry, transform, getCachedData, cacheKey]);

  // Refetch function
  const refetch = useCallback(async (): Promise<void> => {
    // Clear cache for this URL
    cacheRef.current.delete(cacheKey);
    await fetchData();
  }, [fetchData, cacheKey]);

  // Mutate function for optimistic updates
  const mutate = useCallback((newData: T): void => {
    setData(newData);
    // Update cache
    cacheRef.current.set(cacheKey, {
      data: newData,
      timestamp: Date.now()
    });
  }, [cacheKey]);

  // Reset function
  const reset = useCallback((): void => {
    setData(null);
    setError(null);
    setLoading(false);
    cacheRef.current.delete(cacheKey);
  }, [cacheKey]);

  // Effect for immediate fetch
  useEffect(() => {
    if (immediate) {
      fetchData();
    }

    // Cleanup on unmount
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [immediate, fetchData]);

  return {
    data,
    loading,
    error,
    refetch,
    mutate,
    reset
  };
}

/**
 * Hook for API mutations (POST, PUT, DELETE)
 * 
 * @param url - API endpoint URL
 * @param options - Configuration options
 * @returns Mutation state and control functions
 * 
 * @example
 * ```tsx
 * const { mutate, loading, error } = useApiMutation<User>('/api/users', {
 *   method: 'POST',
 *   onSuccess: (data) => console.log('User created:', data),
 *   onError: (error) => console.error('Error:', error)
 * });
 * 
 * const handleSubmit = (userData) => {
 *   mutate(userData);
 * };
 * ```
 */
export function useApiMutation<T, P = any>(
  url: string,
  options: {
    method?: 'POST' | 'PUT' | 'DELETE' | 'PATCH';
    onSuccess?: (data: T) => void;
    onError?: (error: ApiError) => void;
    headers?: Record<string, string>;
    timeout?: number;
  } = {}
): {
  mutate: (payload: P) => Promise<T | null>;
  loading: boolean;
  error: ApiError | null;
  reset: () => void;
} {
  const {
    method = 'POST',
    onSuccess,
    onError,
    headers = {},
    timeout = 10000
  } = options;

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  const mutate = useCallback(async (payload: P): Promise<T | null> => {
    setLoading(true);
    setError(null);

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeout);

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...headers
        },
        body: JSON.stringify(payload),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const result: ApiResponse<T> = await response.json();

      if (!result.success) {
        throw new Error(result.message || 'API request failed');
      }

      onSuccess?.(result.data);
      return result.data;

    } catch (err: any) {
      const apiError: ApiError = {
        message: err.message || 'An error occurred',
        status: err.status,
        code: err.code,
        details: err
      };

      setError(apiError);
      onError?.(apiError);
      return null;

    } finally {
      setLoading(false);
    }
  }, [url, method, headers, timeout, onSuccess, onError]);

  const reset = useCallback((): void => {
    setError(null);
    setLoading(false);
  }, []);

  return {
    mutate,
    loading,
    error,
    reset
  };
}

/**
 * Hook for paginated data fetching
 * 
 * @param url - Base API endpoint URL
 * @param options - Configuration options
 * @returns Paginated data state and control functions
 * 
 * @example
 * ```tsx
 * const {
 *   data,
 *   loading,
 *   error,
 *   hasNextPage,
 *   hasPreviousPage,
 *   loadNextPage,
 *   loadPreviousPage,
 *   goToPage
 * } = usePaginatedApi<User>('/api/users', {
 *   pageSize: 10,
 *   immediate: true
 * });
 * ```
 */
export function usePaginatedApi<T>(
  url: string,
  options: UseApiOptions & {
    pageSize?: number;
    initialPage?: number;
  } = {}
): {
  data: T[];
  loading: boolean;
  error: ApiError | null;
  currentPage: number;
  totalPages: number;
  totalItems: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
  loadNextPage: () => Promise<void>;
  loadPreviousPage: () => Promise<void>;
  goToPage: (page: number) => Promise<void>;
  refetch: () => Promise<void>;
} {
  const {
    pageSize = 10,
    initialPage = 1,
    immediate = true,
    ...apiOptions
  } = options;

  const [currentPage, setCurrentPage] = useState(initialPage);
  const [totalPages, setTotalPages] = useState(0);
  const [totalItems, setTotalItems] = useState(0);
  const [allData, setAllData] = useState<T[]>([]);

  // Build URL with pagination parameters
  const paginatedUrl = useMemo(() => {
    const urlObj = new URL(url, window.location.origin);
    urlObj.searchParams.set('page', currentPage.toString());
    urlObj.searchParams.set('limit', pageSize.toString());
    return urlObj.toString();
  }, [url, currentPage, pageSize]);

  const { data, loading, error, refetch: apiRefetch } = useApi<{
    items: T[];
    total: number;
    page: number;
    limit: number;
  }>(paginatedUrl, {
    ...apiOptions,
    immediate: false // We'll handle immediate loading manually
  });

  // Update pagination state when data changes
  useEffect(() => {
    if (data) {
      setAllData(data.items);
      setTotalItems(data.total);
      setTotalPages(Math.ceil(data.total / pageSize));
    }
  }, [data, pageSize]);

  // Load data for current page
  const loadPage = useCallback(async (page: number): Promise<void> => {
    setCurrentPage(page);
    // The useApi hook will automatically refetch when the URL changes
  }, []);

  const loadNextPage = useCallback(async (): Promise<void> => {
    if (currentPage < totalPages) {
      await loadPage(currentPage + 1);
    }
  }, [currentPage, totalPages, loadPage]);

  const loadPreviousPage = useCallback(async (): Promise<void> => {
    if (currentPage > 1) {
      await loadPage(currentPage - 1);
    }
  }, [currentPage, loadPage]);

  const goToPage = useCallback(async (page: number): Promise<void> => {
    if (page >= 1 && page <= totalPages) {
      await loadPage(page);
    }
  }, [totalPages, loadPage]);

  const refetch = useCallback(async (): Promise<void> => {
    await apiRefetch();
  }, [apiRefetch]);

  // Initial load
  useEffect(() => {
    if (immediate) {
      loadPage(initialPage);
    }
  }, [immediate, initialPage, loadPage]);

  return {
    data: allData,
    loading,
    error,
    currentPage,
    totalPages,
    totalItems,
    hasNextPage: currentPage < totalPages,
    hasPreviousPage: currentPage > 1,
    loadNextPage,
    loadPreviousPage,
    goToPage,
    refetch
  };
}

/**
 * Hook for real-time data with WebSocket connection
 * 
 * @param url - WebSocket URL
 * @param options - Configuration options
 * @returns WebSocket state and control functions
 * 
 * @example
 * ```tsx
 * const { data, connected, error, send } = useWebSocket<Message>('ws://localhost:8080/ws', {
 *   onMessage: (message) => console.log('Received:', message),
 *   onConnect: () => console.log('Connected'),
 *   onDisconnect: () => console.log('Disconnected')
 * });
 * ```
 */
export function useWebSocket<T>(
  url: string,
  options: {
    onMessage?: (data: T) => void;
    onConnect?: () => void;
    onDisconnect?: () => void;
    onError?: (error: Event) => void;
    reconnectInterval?: number;
    maxReconnectAttempts?: number;
  } = {}
): {
  data: T | null;
  connected: boolean;
  error: string | null;
  send: (message: any) => void;
  disconnect: () => void;
  reconnect: () => void;
} {
  const {
    onMessage,
    onConnect,
    onDisconnect,
    onError,
    reconnectInterval = 3000,
    maxReconnectAttempts = 5
  } = options;

  const [data, setData] = useState<T | null>(null);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reconnectAttempts, setReconnectAttempts] = useState(0);

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const connect = useCallback(() => {
    try {
      wsRef.current = new WebSocket(url);

      wsRef.current.onopen = () => {
        setConnected(true);
        setError(null);
        setReconnectAttempts(0);
        onConnect?.();
      };

      wsRef.current.onmessage = (event) => {
        try {
          const messageData: T = JSON.parse(event.data);
          setData(messageData);
          onMessage?.(messageData);
        } catch (err) {
          console.error('Failed to parse WebSocket message:', err);
        }
      };

      wsRef.current.onclose = () => {
        setConnected(false);
        onDisconnect?.();

        // Attempt to reconnect
        if (reconnectAttempts < maxReconnectAttempts) {
          reconnectTimeoutRef.current = setTimeout(() => {
            setReconnectAttempts(prev => prev + 1);
            connect();
          }, reconnectInterval);
        }
      };

      wsRef.current.onerror = (event) => {
        setError('WebSocket connection error');
        onError?.(event);
      };

    } catch (err) {
      setError('Failed to create WebSocket connection');
    }
  }, [url, onMessage, onConnect, onDisconnect, onError, reconnectInterval, maxReconnectAttempts, reconnectAttempts]);

  const disconnect = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
    }
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    setConnected(false);
  }, []);

  const send = useCallback((message: any) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(message));
    } else {
      setError('WebSocket is not connected');
    }
  }, []);

  const reconnect = useCallback(() => {
    disconnect();
    setReconnectAttempts(0);
    connect();
  }, [disconnect, connect]);

  // Connect on mount
  useEffect(() => {
    connect();

    return () => {
      disconnect();
    };
  }, [connect, disconnect]);

  return {
    data,
    connected,
    error,
    send,
    disconnect,
    reconnect
  };
}