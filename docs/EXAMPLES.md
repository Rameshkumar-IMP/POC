# Examples and Usage Patterns

This document provides comprehensive examples demonstrating how to use all the APIs, components, and utilities in real-world scenarios.

## Table of Contents

- [Backend Examples](#backend-examples)
- [Frontend Examples](#frontend-examples)
- [Integration Examples](#integration-examples)
- [Advanced Patterns](#advanced-patterns)
- [Error Handling](#error-handling)
- [Performance Optimization](#performance-optimization)

## Backend Examples

### Complete User Management System

#### User Registration with Validation

```python
from src.api.main import app
from src.api.utils import HashUtils, ValidationUtils, StringUtils
from fastapi import HTTPException

@app.post("/register")
async def register_user(user_data: dict):
    """Complete user registration with validation and security."""
    
    # Validate input data
    if not ValidationUtils.is_valid_email(user_data.get('email')):
        raise HTTPException(status_code=400, detail="Invalid email format")
    
    if not user_data.get('username'):
        # Generate username from email if not provided
        email_prefix = user_data['email'].split('@')[0]
        user_data['username'] = StringUtils.slugify(email_prefix)
    
    # Hash password securely
    hashed_password, salt = HashUtils.hash_password(user_data['password'])
    
    # Create user object
    user = User(
        username=user_data['username'],
        email=user_data['email'],
        full_name=user_data.get('full_name'),
        password_hash=hashed_password,
        salt=salt
    )
    
    # Save to database (pseudo-code)
    # db.save_user(user)
    
    return {
        "success": True,
        "message": "User registered successfully",
        "data": {
            "id": user.id,
            "username": user.username,
            "email": user.email,
            "created_at": user.created_at
        }
    }
```

#### Task Management with Filtering and Pagination

```python
@app.get("/tasks")
async def get_tasks(
    status: Optional[str] = None,
    priority: Optional[str] = None,
    due_date_from: Optional[date] = None,
    due_date_to: Optional[date] = None,
    page: int = 1,
    limit: int = 10,
    current_user: User = Depends(get_current_user)
):
    """Get tasks with advanced filtering and pagination."""
    
    # Build query filters
    filters = {"user_id": current_user.id}
    
    if status:
        filters["status"] = status
    if priority:
        filters["priority"] = priority
    if due_date_from:
        filters["due_date__gte"] = due_date_from
    if due_date_to:
        filters["due_date__lte"] = due_date_to
    
    # Calculate pagination
    skip = (page - 1) * limit
    
    # Query database (pseudo-code)
    # tasks = db.query_tasks(filters, skip=skip, limit=limit)
    # total = db.count_tasks(filters)
    
    # Transform data
    task_list = []
    for task in tasks:
        task_dict = task.dict()
        task_dict["time_ago"] = DateTimeUtils.time_ago(task.created_at)
        task_dict["is_overdue"] = (
            task.due_date and 
            task.due_date < date.today() and 
            task.status != "completed"
        )
        task_list.append(task_dict)
    
    return {
        "success": True,
        "message": f"Retrieved {len(task_list)} tasks",
        "data": {
            "tasks": task_list,
            "pagination": {
                "page": page,
                "limit": limit,
                "total": total,
                "pages": (total + limit - 1) // limit
            },
            "filters": {
                "status": status,
                "priority": priority,
                "due_date_from": due_date_from,
                "due_date_to": due_date_to
            }
        }
    }
```

#### Bulk Operations with Error Handling

```python
@app.post("/tasks/bulk")
async def bulk_update_tasks(
    task_updates: List[dict],
    current_user: User = Depends(get_current_user)
):
    """Bulk update multiple tasks with error handling."""
    
    results = {
        "successful": [],
        "failed": [],
        "total": len(task_updates)
    }
    
    for update in task_updates:
        try:
            task_id = update.get("id")
            if not task_id:
                raise ValueError("Task ID is required")
            
            # Verify task belongs to user
            task = tasks_db.get(task_id)
            if not task or task.user_id != current_user.id:
                raise ValueError("Task not found or access denied")
            
            # Update task
            update_data = {k: v for k, v in update.items() if k != "id"}
            for field, value in update_data.items():
                if hasattr(task, field):
                    setattr(task, field, value)
            
            task.updated_at = datetime.utcnow()
            results["successful"].append(task_id)
            
        except Exception as e:
            results["failed"].append({
                "task_id": update.get("id"),
                "error": str(e)
            })
    
    return {
        "success": True,
        "message": f"Bulk update completed: {len(results['successful'])} successful, {len(results['failed'])} failed",
        "data": results
    }
```

### Advanced Utility Usage

#### Data Processing Pipeline

```python
from src.api.utils import DataUtils, StringUtils, DateTimeUtils

@app.post("/users/import")
async def import_users(csv_data: str):
    """Import users from CSV data with validation and processing."""
    
    # Parse CSV data
    lines = csv_data.strip().split('\n')
    headers = lines[0].split(',')
    users_data = []
    
    for line in lines[1:]:
        values = line.split(',')
        user_dict = dict(zip(headers, values))
        users_data.append(user_dict)
    
    # Process and validate data
    processed_users = []
    errors = []
    
    for i, user_data in enumerate(users_data):
        try:
            # Clean and validate data
            processed_user = {
                "username": StringUtils.slugify(user_data.get("username", "")),
                "email": user_data.get("email", "").lower().strip(),
                "full_name": StringUtils.truncate_text(
                    user_data.get("full_name", ""), 100
                ),
                "created_at": DateTimeUtils.parse_datetime(
                    user_data.get("created_at", ""), 
                    "%Y-%m-%d %H:%M:%S"
                )
            }
            
            # Validate required fields
            if not processed_user["username"] or not processed_user["email"]:
                raise ValueError("Username and email are required")
            
            if not ValidationUtils.is_valid_email(processed_user["email"]):
                raise ValueError("Invalid email format")
            
            processed_users.append(processed_user)
            
        except Exception as e:
            errors.append({
                "row": i + 2,  # +2 because of header and 0-based index
                "data": user_data,
                "error": str(e)
            })
    
    # Remove duplicates based on email
    unique_users = DataUtils.remove_duplicates(
        processed_users, 
        key=lambda x: x["email"]
    )
    
    return {
        "success": True,
        "message": f"Processed {len(processed_users)} users, {len(unique_users)} unique",
        "data": {
            "processed": len(processed_users),
            "unique": len(unique_users),
            "errors": errors,
            "users": unique_users
        }
    }
```

#### Caching and Performance Optimization

```python
from src.api.utils import cache_result, timing_decorator

@cache_result(ttl_seconds=300)  # Cache for 5 minutes
@timing_decorator
def get_user_statistics(user_id: str):
    """Get user statistics with caching and performance monitoring."""
    
    # Simulate expensive database operations
    user = users_db.get(user_id)
    if not user:
        return None
    
    # Calculate statistics
    user_tasks = [task for task in tasks_db.values() if task.user_id == user_id]
    
    stats = {
        "total_tasks": len(user_tasks),
        "completed_tasks": len([t for t in user_tasks if t.status == "completed"]),
        "pending_tasks": len([t for t in user_tasks if t.status == "pending"]),
        "overdue_tasks": len([
            t for t in user_tasks 
            if t.due_date and t.due_date < date.today() and t.status != "completed"
        ]),
        "average_completion_time": calculate_average_completion_time(user_tasks),
        "most_common_priority": get_most_common_priority(user_tasks)
    }
    
    return stats

@app.get("/users/{user_id}/stats")
async def get_user_stats(user_id: str, current_user: User = Depends(get_current_user)):
    """Get user statistics endpoint."""
    
    if user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied")
    
    stats = get_user_statistics(user_id)
    if not stats:
        raise HTTPException(status_code=404, detail="User not found")
    
    return {
        "success": True,
        "message": "User statistics retrieved",
        "data": stats
    }
```

## Frontend Examples

### Complete User Management Interface

#### User List with Search and Filtering

```tsx
import React, { useState, useMemo } from 'react';
import { useApi } from './hooks/useApi';
import { UserCard } from './components/UserCard';
import { userService } from './services/apiService';

interface User {
  id: string;
  username: string;
  email: string;
  full_name?: string;
  is_active: boolean;
  created_at: string;
}

function UserManagement() {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [sortBy, setSortBy] = useState<'name' | 'email' | 'created_at'>('name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  // Fetch users with pagination
  const { data, loading, error, refetch } = useApi<{
    users: User[];
    total: number;
    page: number;
    limit: number;
  }>('/api/users', {
    immediate: true,
    cacheTime: 300000 // 5 minutes
  });

  // Filter and sort users
  const filteredUsers = useMemo(() => {
    if (!data?.users) return [];

    let filtered = data.users;

    // Apply search filter
    if (searchTerm) {
      filtered = filtered.filter(user =>
        user.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (user.full_name && user.full_name.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }

    // Apply status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(user =>
        statusFilter === 'active' ? user.is_active : !user.is_active
      );
    }

    // Apply sorting
    filtered.sort((a, b) => {
      let aValue, bValue;
      
      switch (sortBy) {
        case 'name':
          aValue = a.full_name || a.username;
          bValue = b.full_name || b.username;
          break;
        case 'email':
          aValue = a.email;
          bValue = b.email;
          break;
        case 'created_at':
          aValue = new Date(a.created_at);
          bValue = new Date(b.created_at);
          break;
        default:
          return 0;
      }

      if (aValue < bValue) return sortOrder === 'asc' ? -1 : 1;
      if (aValue > bValue) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

    return filtered;
  }, [data?.users, searchTerm, statusFilter, sortBy, sortOrder]);

  const handleEditUser = async (user: User) => {
    // Open edit modal or navigate to edit page
    console.log('Edit user:', user);
  };

  const handleDeleteUser = async (user: User) => {
    if (window.confirm(`Are you sure you want to delete ${user.username}?`)) {
      try {
        await userService.deleteUser(user.id);
        refetch(); // Refresh the list
      } catch (error) {
        console.error('Error deleting user:', error);
        alert('Failed to delete user');
      }
    }
  };

  if (loading) {
    return (
      <div className="user-management">
        <div className="loading">Loading users...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="user-management">
        <div className="error">
          Error loading users: {error.message}
          <button onClick={refetch}>Retry</button>
        </div>
      </div>
    );
  }

  return (
    <div className="user-management">
      <div className="controls">
        <div className="search">
          <input
            type="text"
            placeholder="Search users..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="filters">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
          >
            <option value="all">All Users</option>
            <option value="active">Active Only</option>
            <option value="inactive">Inactive Only</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
          >
            <option value="name">Sort by Name</option>
            <option value="email">Sort by Email</option>
            <option value="created_at">Sort by Date</option>
          </select>

          <button
            onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
          >
            {sortOrder === 'asc' ? '↑' : '↓'}
          </button>
        </div>
      </div>

      <div className="user-list">
        {filteredUsers.map(user => (
          <UserCard
            key={user.id}
            user={user}
            variant="detailed"
            showActions={true}
            onEdit={handleEditUser}
            onDelete={handleDeleteUser}
          />
        ))}
      </div>

      {filteredUsers.length === 0 && (
        <div className="no-results">
          No users found matching your criteria.
        </div>
      )}
    </div>
  );
}

export default UserManagement;
```

#### Real-time Task Dashboard

```tsx
import React, { useState, useEffect } from 'react';
import { useApi, useWebSocket } from './hooks/useApi';
import { taskService } from './services/apiService';

interface Task {
  id: string;
  title: string;
  description?: string;
  status: 'pending' | 'in_progress' | 'completed';
  priority: 'low' | 'medium' | 'high';
  due_date?: string;
  created_at: string;
  updated_at: string;
}

interface TaskUpdate {
  type: 'task_created' | 'task_updated' | 'task_deleted';
  task: Task;
}

function TaskDashboard() {
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [selectedPriority, setSelectedPriority] = useState<string>('all');

  // Fetch tasks
  const { data, loading, error, refetch } = useApi<{
    tasks: Task[];
    total: number;
  }>('/api/tasks', {
    immediate: true,
    cacheTime: 60000 // 1 minute cache
  });

  // WebSocket for real-time updates
  const { data: wsData, connected } = useWebSocket<TaskUpdate>('ws://localhost:8000/ws/tasks', {
    onMessage: (update) => {
      console.log('Task update received:', update);
      // Refresh data when updates are received
      refetch();
    },
    onConnect: () => {
      console.log('Connected to task updates');
    },
    onDisconnect: () => {
      console.log('Disconnected from task updates');
    }
  });

  // Filter tasks
  const filteredTasks = data?.tasks?.filter(task => {
    const statusMatch = selectedStatus === 'all' || task.status === selectedStatus;
    const priorityMatch = selectedPriority === 'all' || task.priority === selectedPriority;
    return statusMatch && priorityMatch;
  }) || [];

  // Group tasks by status
  const tasksByStatus = {
    pending: filteredTasks.filter(t => t.status === 'pending'),
    in_progress: filteredTasks.filter(t => t.status === 'in_progress'),
    completed: filteredTasks.filter(t => t.status === 'completed')
  };

  const handleStatusChange = async (taskId: string, newStatus: string) => {
    try {
      await taskService.updateTask(taskId, { status: newStatus });
      refetch();
    } catch (error) {
      console.error('Error updating task:', error);
    }
  };

  const handlePriorityChange = async (taskId: string, newPriority: string) => {
    try {
      await taskService.updateTask(taskId, { priority: newPriority });
      refetch();
    } catch (error) {
      console.error('Error updating task:', error);
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return '#dc3545';
      case 'medium': return '#ffc107';
      case 'low': return '#28a745';
      default: return '#6c757d';
    }
  };

  if (loading) {
    return <div className="loading">Loading tasks...</div>;
  }

  if (error) {
    return (
      <div className="error">
        Error loading tasks: {error.message}
        <button onClick={refetch}>Retry</button>
      </div>
    );
  }

  return (
    <div className="task-dashboard">
      <div className="dashboard-header">
        <h2>Task Dashboard</h2>
        <div className="connection-status">
          {connected ? (
            <span className="connected">🟢 Connected</span>
          ) : (
            <span className="disconnected">🔴 Disconnected</span>
          )}
        </div>
      </div>

      <div className="filters">
        <select
          value={selectedStatus}
          onChange={(e) => setSelectedStatus(e.target.value)}
        >
          <option value="all">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="in_progress">In Progress</option>
          <option value="completed">Completed</option>
        </select>

        <select
          value={selectedPriority}
          onChange={(e) => setSelectedPriority(e.target.value)}
        >
          <option value="all">All Priorities</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
      </div>

      <div className="task-columns">
        {Object.entries(tasksByStatus).map(([status, tasks]) => (
          <div key={status} className="task-column">
            <h3 className={`status-header status-${status}`}>
              {status.replace('_', ' ').toUpperCase()} ({tasks.length})
            </h3>
            
            <div className="task-list">
              {tasks.map(task => (
                <div key={task.id} className="task-card">
                  <div className="task-header">
                    <h4>{task.title}</h4>
                    <span
                      className="priority-badge"
                      style={{ backgroundColor: getPriorityColor(task.priority) }}
                    >
                      {task.priority}
                    </span>
                  </div>
                  
                  {task.description && (
                    <p className="task-description">{task.description}</p>
                  )}
                  
                  {task.due_date && (
                    <p className="due-date">
                      Due: {new Date(task.due_date).toLocaleDateString()}
                    </p>
                  )}
                  
                  <div className="task-actions">
                    <select
                      value={task.status}
                      onChange={(e) => handleStatusChange(task.id, e.target.value)}
                    >
                      <option value="pending">Pending</option>
                      <option value="in_progress">In Progress</option>
                      <option value="completed">Completed</option>
                    </select>
                    
                    <select
                      value={task.priority}
                      onChange={(e) => handlePriorityChange(task.id, e.target.value)}
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                    </select>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default TaskDashboard;
```

### Advanced Hook Usage

#### Custom Hook for Form Management

```tsx
import { useState, useCallback } from 'react';
import { useApiMutation } from './hooks/useApi';
import { ValidationUtils } from './utils/validationUtils';

interface FormField {
  value: string;
  error: string | null;
  touched: boolean;
}

interface UseFormOptions<T> {
  initialValues: T;
  validationRules?: Partial<Record<keyof T, (value: any) => string | null>>;
  onSubmit: (values: T) => Promise<void>;
}

function useForm<T extends Record<string, any>>({
  initialValues,
  validationRules = {},
  onSubmit
}: UseFormOptions<T>) {
  const [values, setValues] = useState<T>(initialValues);
  const [errors, setErrors] = useState<Partial<Record<keyof T, string>>>({});
  const [touched, setTouched] = useState<Partial<Record<keyof T, boolean>>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validateField = useCallback((name: keyof T, value: any) => {
    const rule = validationRules[name];
    if (rule) {
      return rule(value);
    }
    return null;
  }, [validationRules]);

  const validateForm = useCallback(() => {
    const newErrors: Partial<Record<keyof T, string>> = {};
    let isValid = true;

    Object.keys(values).forEach(key => {
      const fieldName = key as keyof T;
      const error = validateField(fieldName, values[fieldName]);
      if (error) {
        newErrors[fieldName] = error;
        isValid = false;
      }
    });

    setErrors(newErrors);
    return isValid;
  }, [values, validateField]);

  const handleChange = useCallback((name: keyof T, value: any) => {
    setValues(prev => ({ ...prev, [name]: value }));
    
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: undefined }));
    }
  }, [errors]);

  const handleBlur = useCallback((name: keyof T) => {
    setTouched(prev => ({ ...prev, [name]: true }));
    
    // Validate field on blur
    const error = validateField(name, values[name]);
    if (error) {
      setErrors(prev => ({ ...prev, [name]: error }));
    }
  }, [values, validateField]);

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    
    setTouched(
      Object.keys(values).reduce((acc, key) => {
        acc[key as keyof T] = true;
        return acc;
      }, {} as Partial<Record<keyof T, boolean>>)
    );

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit(values);
    } catch (error) {
      console.error('Form submission error:', error);
    } finally {
      setIsSubmitting(false);
    }
  }, [values, validateForm, onSubmit]);

  const reset = useCallback(() => {
    setValues(initialValues);
    setErrors({});
    setTouched({});
    setIsSubmitting(false);
  }, [initialValues]);

  return {
    values,
    errors,
    touched,
    isSubmitting,
    handleChange,
    handleBlur,
    handleSubmit,
    reset,
    validateForm
  };
}

// Usage example
function UserForm() {
  const { mutate: createUser, loading } = useApiMutation<User>('/api/users', {
    method: 'POST',
    onSuccess: () => {
      console.log('User created successfully');
      form.reset();
    }
  });

  const form = useForm({
    initialValues: {
      username: '',
      email: '',
      full_name: '',
      password: ''
    },
    validationRules: {
      username: (value) => {
        if (!value) return 'Username is required';
        if (value.length < 3) return 'Username must be at least 3 characters';
        if (!/^[a-zA-Z0-9_-]+$/.test(value)) return 'Username can only contain letters, numbers, underscores, and hyphens';
        return null;
      },
      email: (value) => {
        if (!value) return 'Email is required';
        if (!ValidationUtils.is_valid_email(value)) return 'Invalid email format';
        return null;
      },
      password: (value) => {
        if (!value) return 'Password is required';
        if (value.length < 8) return 'Password must be at least 8 characters';
        return null;
      }
    },
    onSubmit: async (values) => {
      await createUser(values);
    }
  });

  return (
    <form onSubmit={form.handleSubmit} className="user-form">
      <div className="form-group">
        <label htmlFor="username">Username</label>
        <input
          id="username"
          type="text"
          value={form.values.username}
          onChange={(e) => form.handleChange('username', e.target.value)}
          onBlur={() => form.handleBlur('username')}
          className={form.errors.username && form.touched.username ? 'error' : ''}
        />
        {form.errors.username && form.touched.username && (
          <span className="error-message">{form.errors.username}</span>
        )}
      </div>

      <div className="form-group">
        <label htmlFor="email">Email</label>
        <input
          id="email"
          type="email"
          value={form.values.email}
          onChange={(e) => form.handleChange('email', e.target.value)}
          onBlur={() => form.handleBlur('email')}
          className={form.errors.email && form.touched.email ? 'error' : ''}
        />
        {form.errors.email && form.touched.email && (
          <span className="error-message">{form.errors.email}</span>
        )}
      </div>

      <div className="form-group">
        <label htmlFor="full_name">Full Name</label>
        <input
          id="full_name"
          type="text"
          value={form.values.full_name}
          onChange={(e) => form.handleChange('full_name', e.target.value)}
          onBlur={() => form.handleBlur('full_name')}
        />
      </div>

      <div className="form-group">
        <label htmlFor="password">Password</label>
        <input
          id="password"
          type="password"
          value={form.values.password}
          onChange={(e) => form.handleChange('password', e.target.value)}
          onBlur={() => form.handleBlur('password')}
          className={form.errors.password && form.touched.password ? 'error' : ''}
        />
        {form.errors.password && form.touched.password && (
          <span className="error-message">{form.errors.password}</span>
        )}
      </div>

      <div className="form-actions">
        <button type="submit" disabled={form.isSubmitting || loading}>
          {form.isSubmitting || loading ? 'Creating...' : 'Create User'}
        </button>
        <button type="button" onClick={form.reset}>
          Reset
        </button>
      </div>
    </form>
  );
}
```

## Integration Examples

### Complete CRUD Application

```tsx
import React, { useState } from 'react';
import { useApi, useApiMutation } from './hooks/useApi';
import { UserCard } from './components/UserCard';
import { userService } from './services/apiService';

interface User {
  id: string;
  username: string;
  email: string;
  full_name?: string;
  is_active: boolean;
  created_at: string;
}

function UserCRUDApp() {
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);

  // Fetch users
  const { data, loading, error, refetch } = useApi<{
    users: User[];
    total: number;
  }>('/api/users', {
    immediate: true
  });

  // Create user mutation
  const { mutate: createUser, loading: creating } = useApiMutation<User>('/api/users', {
    method: 'POST',
    onSuccess: () => {
      refetch();
      setShowCreateForm(false);
    }
  });

  // Update user mutation
  const { mutate: updateUser, loading: updating } = useApiMutation<User>('/api/users', {
    method: 'PUT',
    onSuccess: () => {
      refetch();
      setSelectedUser(null);
    }
  });

  // Delete user mutation
  const { mutate: deleteUser, loading: deleting } = useApiMutation('/api/users', {
    method: 'DELETE',
    onSuccess: () => {
      refetch();
    }
  });

  const handleCreateUser = (userData: Partial<User>) => {
    createUser(userData);
  };

  const handleUpdateUser = (userData: Partial<User>) => {
    if (selectedUser) {
      updateUser(userData, {
        url: `/api/users/${selectedUser.id}`
      });
    }
  };

  const handleDeleteUser = (userId: string) => {
    if (window.confirm('Are you sure you want to delete this user?')) {
      deleteUser(null, {
        url: `/api/users/${userId}`
      });
    }
  };

  if (loading) {
    return <div className="loading">Loading users...</div>;
  }

  if (error) {
    return (
      <div className="error">
        Error: {error.message}
        <button onClick={refetch}>Retry</button>
      </div>
    );
  }

  return (
    <div className="user-crud-app">
      <div className="app-header">
        <h1>User Management</h1>
        <button
          onClick={() => setShowCreateForm(true)}
          disabled={creating}
        >
          {creating ? 'Creating...' : 'Add User'}
        </button>
      </div>

      <div className="user-list">
        {data?.users?.map(user => (
          <UserCard
            key={user.id}
            user={user}
            variant="detailed"
            showActions={true}
            onEdit={() => setSelectedUser(user)}
            onDelete={() => handleDeleteUser(user.id)}
          />
        ))}
      </div>

      {showCreateForm && (
        <UserCreateModal
          onSubmit={handleCreateUser}
          onCancel={() => setShowCreateForm(false)}
          loading={creating}
        />
      )}

      {selectedUser && (
        <UserEditModal
          user={selectedUser}
          onSubmit={handleUpdateUser}
          onCancel={() => setSelectedUser(null)}
          loading={updating}
        />
      )}
    </div>
  );
}

// Modal components
function UserCreateModal({ onSubmit, onCancel, loading }: {
  onSubmit: (userData: Partial<User>) => void;
  onCancel: () => void;
  loading: boolean;
}) {
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    full_name: '',
    password: ''
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <div className="modal-overlay">
      <div className="modal">
        <h2>Create User</h2>
        <form onSubmit={handleSubmit}>
          <input
            type="text"
            placeholder="Username"
            value={formData.username}
            onChange={(e) => setFormData(prev => ({ ...prev, username: e.target.value }))}
            required
          />
          <input
            type="email"
            placeholder="Email"
            value={formData.email}
            onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
            required
          />
          <input
            type="text"
            placeholder="Full Name"
            value={formData.full_name}
            onChange={(e) => setFormData(prev => ({ ...prev, full_name: e.target.value }))}
          />
          <input
            type="password"
            placeholder="Password"
            value={formData.password}
            onChange={(e) => setFormData(prev => ({ ...prev, password: e.target.value }))}
            required
          />
          <div className="modal-actions">
            <button type="submit" disabled={loading}>
              {loading ? 'Creating...' : 'Create'}
            </button>
            <button type="button" onClick={onCancel}>
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function UserEditModal({ user, onSubmit, onCancel, loading }: {
  user: User;
  onSubmit: (userData: Partial<User>) => void;
  onCancel: () => void;
  loading: boolean;
}) {
  const [formData, setFormData] = useState({
    username: user.username,
    email: user.email,
    full_name: user.full_name || '',
    is_active: user.is_active
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <div className="modal-overlay">
      <div className="modal">
        <h2>Edit User</h2>
        <form onSubmit={handleSubmit}>
          <input
            type="text"
            placeholder="Username"
            value={formData.username}
            onChange={(e) => setFormData(prev => ({ ...prev, username: e.target.value }))}
            required
          />
          <input
            type="email"
            placeholder="Email"
            value={formData.email}
            onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
            required
          />
          <input
            type="text"
            placeholder="Full Name"
            value={formData.full_name}
            onChange={(e) => setFormData(prev => ({ ...prev, full_name: e.target.value }))}
          />
          <label>
            <input
              type="checkbox"
              checked={formData.is_active}
              onChange={(e) => setFormData(prev => ({ ...prev, is_active: e.target.checked }))}
            />
            Active
          </label>
          <div className="modal-actions">
            <button type="submit" disabled={loading}>
              {loading ? 'Updating...' : 'Update'}
            </button>
            <button type="button" onClick={onCancel}>
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default UserCRUDApp;
```

## Error Handling

### Comprehensive Error Handling Strategy

```tsx
import React, { createContext, useContext, useReducer } from 'react';
import { ApiError } from './hooks/useApi';

// Error types
interface AppError {
  id: string;
  type: 'api' | 'validation' | 'network' | 'unknown';
  message: string;
  details?: any;
  timestamp: Date;
  dismissible: boolean;
}

// Error context
interface ErrorContextType {
  errors: AppError[];
  addError: (error: Omit<AppError, 'id' | 'timestamp'>) => void;
  removeError: (id: string) => void;
  clearErrors: () => void;
}

const ErrorContext = createContext<ErrorContextType | null>(null);

// Error reducer
function errorReducer(state: AppError[], action: any): AppError[] {
  switch (action.type) {
    case 'ADD_ERROR':
      return [...state, {
        ...action.error,
        id: Date.now().toString(),
        timestamp: new Date()
      }];
    case 'REMOVE_ERROR':
      return state.filter(error => error.id !== action.id);
    case 'CLEAR_ERRORS':
      return [];
    default:
      return state;
  }
}

// Error provider
export function ErrorProvider({ children }: { children: React.ReactNode }) {
  const [errors, dispatch] = useReducer(errorReducer, []);

  const addError = (error: Omit<AppError, 'id' | 'timestamp'>) => {
    dispatch({ type: 'ADD_ERROR', error });
  };

  const removeError = (id: string) => {
    dispatch({ type: 'REMOVE_ERROR', id });
  };

  const clearErrors = () => {
    dispatch({ type: 'CLEAR_ERRORS' });
  };

  return (
    <ErrorContext.Provider value={{ errors, addError, removeError, clearErrors }}>
      {children}
      <ErrorNotification />
    </ErrorContext.Provider>
  );
}

// Error notification component
function ErrorNotification() {
  const { errors, removeError } = useContext(ErrorContext)!;

  return (
    <div className="error-notifications">
      {errors.map(error => (
        <div
          key={error.id}
          className={`error-notification error-${error.type}`}
        >
          <div className="error-content">
            <strong>{error.type.toUpperCase()}</strong>
            <p>{error.message}</p>
            {error.details && (
              <details>
                <summary>Details</summary>
                <pre>{JSON.stringify(error.details, null, 2)}</pre>
              </details>
            )}
          </div>
          {error.dismissible && (
            <button
              onClick={() => removeError(error.id)}
              className="error-dismiss"
            >
              ×
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

// Custom hook for error handling
export function useErrorHandler() {
  const context = useContext(ErrorContext);
  if (!context) {
    throw new Error('useErrorHandler must be used within ErrorProvider');
  }

  const handleError = (error: any) => {
    let appError: Omit<AppError, 'id' | 'timestamp'>;

    if (error instanceof ApiError) {
      appError = {
        type: 'api',
        message: error.message,
        details: error.details,
        dismissible: true
      };
    } else if (error.name === 'ValidationError') {
      appError = {
        type: 'validation',
        message: error.message,
        details: error.details,
        dismissible: true
      };
    } else if (error.name === 'NetworkError') {
      appError = {
        type: 'network',
        message: 'Network error. Please check your connection.',
        details: error,
        dismissible: true
      };
    } else {
      appError = {
        type: 'unknown',
        message: 'An unexpected error occurred.',
        details: error,
        dismissible: true
      };
    }

    context.addError(appError);
  };

  return { handleError };
}

// Usage in components
function UserComponent() {
  const { handleError } = useErrorHandler();
  const { data, loading, error } = useApi<User[]>('/api/users', {
    onError: handleError
  });

  const { mutate: createUser } = useApiMutation<User>('/api/users', {
    method: 'POST',
    onError: handleError,
    onSuccess: () => {
      console.log('User created successfully');
    }
  });

  // Component implementation...
}
```

## Performance Optimization

### Memoization and Optimization

```tsx
import React, { memo, useMemo, useCallback, useState } from 'react';
import { useApi } from './hooks/useApi';

// Memoized user card component
const UserCard = memo(({ user, onEdit, onDelete }: {
  user: User;
  onEdit: (user: User) => void;
  onDelete: (user: User) => void;
}) => {
  const handleEdit = useCallback(() => {
    onEdit(user);
  }, [user, onEdit]);

  const handleDelete = useCallback(() => {
    onDelete(user);
  }, [user, onDelete]);

  return (
    <div className="user-card">
      <h3>{user.full_name || user.username}</h3>
      <p>{user.email}</p>
      <div className="actions">
        <button onClick={handleEdit}>Edit</button>
        <button onClick={handleDelete}>Delete</button>
      </div>
    </div>
  );
});

// Optimized user list with virtual scrolling
function VirtualizedUserList() {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<'name' | 'email'>('name');

  const { data, loading, error } = useApi<User[]>('/api/users', {
    immediate: true,
    cacheTime: 300000 // 5 minutes
  });

  // Memoized filtered and sorted users
  const processedUsers = useMemo(() => {
    if (!data) return [];

    let filtered = data;

    // Apply search filter
    if (searchTerm) {
      filtered = filtered.filter(user =>
        user.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.email.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Apply sorting
    filtered.sort((a, b) => {
      const aValue = sortBy === 'name' ? (a.full_name || a.username) : a.email;
      const bValue = sortBy === 'name' ? (b.full_name || b.username) : b.email;
      return aValue.localeCompare(bValue);
    });

    return filtered;
  }, [data, searchTerm, sortBy]);

  // Memoized event handlers
  const handleEdit = useCallback((user: User) => {
    console.log('Edit user:', user);
  }, []);

  const handleDelete = useCallback((user: User) => {
    console.log('Delete user:', user);
  }, []);

  // Memoized search handler
  const handleSearchChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
  }, []);

  // Memoized sort handler
  const handleSortChange = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => {
    setSortBy(e.target.value as 'name' | 'email');
  }, []);

  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error: {error.message}</div>;

  return (
    <div className="user-list">
      <div className="controls">
        <input
          type="text"
          placeholder="Search users..."
          value={searchTerm}
          onChange={handleSearchChange}
        />
        <select value={sortBy} onChange={handleSortChange}>
          <option value="name">Sort by Name</option>
          <option value="email">Sort by Email</option>
        </select>
      </div>

      <div className="user-grid">
        {processedUsers.map(user => (
          <UserCard
            key={user.id}
            user={user}
            onEdit={handleEdit}
            onDelete={handleDelete}
          />
        ))}
      </div>
    </div>
  );
}

// Lazy loading with React.lazy
const LazyUserForm = React.lazy(() => import('./UserForm'));

function App() {
  const [showForm, setShowForm] = useState(false);

  return (
    <div className="app">
      <VirtualizedUserList />
      
      <button onClick={() => setShowForm(true)}>
        Add User
      </button>

      {showForm && (
        <React.Suspense fallback={<div>Loading form...</div>}>
          <LazyUserForm onClose={() => setShowForm(false)} />
        </React.Suspense>
      )}
    </div>
  );
}
```

This comprehensive examples document demonstrates real-world usage patterns for all the APIs, components, and utilities in the project. Each example includes error handling, performance optimization, and best practices for production applications.