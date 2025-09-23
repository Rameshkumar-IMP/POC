# Component Guide

This guide provides detailed documentation for all React components, custom hooks, and utility functions in the frontend application.

## Table of Contents

- [React Components](#react-components)
- [Custom Hooks](#custom-hooks)
- [Service Layer](#service-layer)
- [Utility Functions](#utility-functions)
- [Styling Guide](#styling-guide)
- [Best Practices](#best-practices)

## React Components

### UserCard Component

**Location:** `src/components/UserCard.tsx`

A versatile component for displaying user information in various formats.

#### Props Interface

```typescript
interface UserCardProps {
  user: User;
  variant?: 'default' | 'compact' | 'detailed';
  showActions?: boolean;
  clickable?: boolean;
  onClick?: (user: User) => void;
  onEdit?: (user: User) => void;
  onDelete?: (user: User) => void;
  className?: string;
  loading?: boolean;
}
```

#### User Interface

```typescript
interface User {
  id: string;
  username: string;
  email: string;
  full_name?: string;
  is_active: boolean;
  created_at: string;
  avatar_url?: string;
}
```

#### Usage Examples

##### Basic Usage
```tsx
import { UserCard } from './components/UserCard';

const user = {
  id: '1',
  username: 'johndoe',
  email: 'john@example.com',
  full_name: 'John Doe',
  is_active: true,
  created_at: '2023-01-01T00:00:00Z'
};

<UserCard user={user} />
```

##### Compact Variant
```tsx
<UserCard 
  user={user}
  variant="compact"
  showActions={true}
  onEdit={(user) => handleEdit(user)}
  onDelete={(user) => handleDelete(user)}
/>
```

##### Detailed Variant with Click Handler
```tsx
<UserCard 
  user={user}
  variant="detailed"
  clickable={true}
  onClick={(user) => navigateToUser(user.id)}
  showActions={true}
  onEdit={(user) => openEditModal(user)}
  onDelete={(user) => confirmDelete(user)}
/>
```

##### Loading State
```tsx
<UserCard user={user} loading={true} />
```

#### Features

- **Multiple Variants**: Default, compact, and detailed display modes
- **Interactive Actions**: Edit and delete buttons with custom handlers
- **Clickable Cards**: Optional click handling for navigation
- **Loading State**: Built-in skeleton loading animation
- **Responsive Design**: Adapts to different screen sizes
- **Accessibility**: ARIA labels, keyboard navigation, and screen reader support
- **Dark Mode**: Automatic dark mode support via CSS media queries

#### Styling

The component uses CSS modules with the following key classes:

- `.user-card`: Main container
- `.user-card--compact`: Compact variant styling
- `.user-card--detailed`: Detailed variant styling
- `.user-card--clickable`: Clickable state styling
- `.user-card--loading`: Loading state styling
- `.user-card__avatar`: Avatar container
- `.user-card__content`: Content area
- `.user-card__actions`: Action buttons container

#### Customization

You can customize the component by:

1. **Adding custom CSS classes:**
```tsx
<UserCard user={user} className="my-custom-class" />
```

2. **Overriding default styles:**
```css
.user-card.my-custom-class {
  border: 2px solid #007bff;
  border-radius: 12px;
}
```

3. **Using CSS custom properties:**
```css
.user-card {
  --card-padding: 1.5rem;
  --card-border-radius: 8px;
  --card-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}
```

## Custom Hooks

### useApi Hook

**Location:** `src/hooks/useApi.ts`

A comprehensive hook for API data fetching with built-in caching, error handling, and retry logic.

#### Basic Usage

```tsx
import { useApi } from './hooks/useApi';

function UserList() {
  const { data, loading, error, refetch } = useApi<User[]>('/api/users');

  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error: {error.message}</div>;

  return (
    <div>
      {data?.map(user => (
        <div key={user.id}>{user.name}</div>
      ))}
    </div>
  );
}
```

#### Advanced Configuration

```tsx
const { data, loading, error, refetch, mutate, reset } = useApi<User[]>('/api/users', {
  immediate: true,           // Fetch immediately on mount
  cacheTime: 300000,        // Cache for 5 minutes
  retry: { 
    attempts: 3,            // Retry up to 3 times
    delay: 1000             // Wait 1 second between retries
  },
  timeout: 10000,           // 10 second timeout
  headers: {                // Custom headers
    'X-Custom-Header': 'value'
  },
  transform: (data) => {    // Transform response data
    return data.map(user => ({
      ...user,
      displayName: user.full_name || user.username
    }));
  }
});
```

#### Hook Return Values

| Property | Type | Description |
|----------|------|-------------|
| `data` | `T \| null` | Fetched data or null |
| `loading` | `boolean` | Loading state |
| `error` | `ApiError \| null` | Error information |
| `refetch` | `() => Promise<void>` | Function to refetch data |
| `mutate` | `(data: T) => void` | Function for optimistic updates |
| `reset` | `() => void` | Function to reset state |

#### Error Handling

```tsx
const { data, loading, error, refetch } = useApi<User[]>('/api/users', {
  onError: (error) => {
    console.error('API Error:', error);
    // Custom error handling logic
    if (error.status === 401) {
      // Handle authentication error
      redirectToLogin();
    }
  }
});

// Manual error handling
if (error) {
  return (
    <div className="error-container">
      <h3>Error Loading Data</h3>
      <p>{error.message}</p>
      <button onClick={refetch}>Retry</button>
    </div>
  );
}
```

### useApiMutation Hook

For API mutations (POST, PUT, DELETE operations).

#### Basic Usage

```tsx
import { useApiMutation } from './hooks/useApi';

function CreateUser() {
  const { mutate, loading, error, reset } = useApiMutation<User>('/api/users', {
    method: 'POST',
    onSuccess: (data) => {
      console.log('User created:', data);
      // Handle success (e.g., redirect, show notification)
    },
    onError: (error) => {
      console.error('Error creating user:', error);
      // Handle error (e.g., show error message)
    }
  });

  const handleSubmit = (userData: UserCreateData) => {
    mutate(userData);
  };

  return (
    <form onSubmit={handleSubmit}>
      {/* Form fields */}
      <button type="submit" disabled={loading}>
        {loading ? 'Creating...' : 'Create User'}
      </button>
      {error && <div className="error">{error.message}</div>}
    </form>
  );
}
```

#### Advanced Usage with Optimistic Updates

```tsx
function UpdateUser({ userId }: { userId: string }) {
  const { mutate, loading, error } = useApiMutation<User>(`/api/users/${userId}`, {
    method: 'PUT',
    onSuccess: (data) => {
      // Update local state or refetch data
      queryClient.setQueryData(['user', userId], data);
    }
  });

  const handleUpdate = (userData: Partial<User>) => {
    // Optimistic update
    queryClient.setQueryData(['user', userId], (old: User) => ({
      ...old,
      ...userData
    }));

    // Make API call
    mutate(userData);
  };

  return (
    <button onClick={() => handleUpdate({ is_active: false })}>
      Deactivate User
    </button>
  );
}
```

### usePaginatedApi Hook

For handling paginated data with built-in pagination controls.

#### Basic Usage

```tsx
import { usePaginatedApi } from './hooks/useApi';

function PaginatedUserList() {
  const {
    data,
    loading,
    error,
    currentPage,
    totalPages,
    totalItems,
    hasNextPage,
    hasPreviousPage,
    loadNextPage,
    loadPreviousPage,
    goToPage,
    refetch
  } = usePaginatedApi<User>('/api/users', {
    pageSize: 10,
    immediate: true
  });

  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error: {error.message}</div>;

  return (
    <div>
      <div className="user-list">
        {data.map(user => (
          <UserCard key={user.id} user={user} />
        ))}
      </div>
      
      <div className="pagination">
        <button 
          onClick={loadPreviousPage} 
          disabled={!hasPreviousPage}
        >
          Previous
        </button>
        
        <span>
          Page {currentPage} of {totalPages} ({totalItems} total)
        </span>
        
        <button 
          onClick={loadNextPage} 
          disabled={!hasNextPage}
        >
          Next
        </button>
      </div>
    </div>
  );
}
```

#### Advanced Pagination with Page Selection

```tsx
function AdvancedPagination() {
  const {
    data,
    currentPage,
    totalPages,
    goToPage
  } = usePaginatedApi<User>('/api/users', {
    pageSize: 20,
    initialPage: 1
  });

  const renderPageNumbers = () => {
    const pages = [];
    const maxVisiblePages = 5;
    const startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
    const endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);

    for (let i = startPage; i <= endPage; i++) {
      pages.push(
        <button
          key={i}
          onClick={() => goToPage(i)}
          className={i === currentPage ? 'active' : ''}
        >
          {i}
        </button>
      );
    }

    return pages;
  };

  return (
    <div className="pagination">
      {renderPageNumbers()}
    </div>
  );
}
```

### useWebSocket Hook

For real-time data with WebSocket connections.

#### Basic Usage

```tsx
import { useWebSocket } from './hooks/useApi';

function RealTimeChat() {
  const { data, connected, error, send } = useWebSocket<Message>('ws://localhost:8080/chat', {
    onMessage: (message) => {
      console.log('New message:', message);
      // Handle incoming message
    },
    onConnect: () => {
      console.log('Connected to chat');
    },
    onDisconnect: () => {
      console.log('Disconnected from chat');
    },
    onError: (error) => {
      console.error('WebSocket error:', error);
    }
  });

  const sendMessage = (text: string) => {
    send({
      type: 'message',
      content: text,
      timestamp: Date.now(),
      userId: currentUser.id
    });
  };

  return (
    <div className="chat">
      <div className="status">
        Status: {connected ? 'Connected' : 'Disconnected'}
        {error && <span className="error">Error: {error}</span>}
      </div>
      
      <div className="messages">
        {/* Render messages */}
      </div>
      
      <div className="input">
        <input 
          type="text" 
          onKeyPress={(e) => {
            if (e.key === 'Enter') {
              sendMessage(e.target.value);
              e.target.value = '';
            }
          }}
        />
      </div>
    </div>
  );
}
```

#### Advanced WebSocket Usage with Reconnection

```tsx
function AdvancedWebSocket() {
  const { data, connected, error, send, reconnect } = useWebSocket<Notification>('ws://localhost:8080/notifications', {
    reconnectInterval: 3000,      // Reconnect every 3 seconds
    maxReconnectAttempts: 5,      // Try up to 5 times
    onMessage: (notification) => {
      // Show notification to user
      showNotification(notification);
    }
  });

  const handleReconnect = () => {
    reconnect();
  };

  return (
    <div>
      <div className="connection-status">
        {connected ? (
          <span className="connected">Connected</span>
        ) : (
          <span className="disconnected">
            Disconnected
            <button onClick={handleReconnect}>Reconnect</button>
          </span>
        )}
      </div>
    </div>
  );
}
```

## Service Layer

### ApiService Class

**Location:** `src/services/apiService.ts`

A centralized service for HTTP requests with interceptors and error handling.

#### Basic Setup

```typescript
import { ApiService } from './services/apiService';

const apiService = new ApiService({
  baseUrl: 'https://api.example.com',
  timeout: 10000,
  defaultHeaders: {
    'Content-Type': 'application/json'
  }
});
```

#### Adding Interceptors

```typescript
// Request interceptor for authentication
const removeAuthInterceptor = apiService.addRequestInterceptor((config) => {
  const token = localStorage.getItem('authToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor for error handling
const removeErrorInterceptor = apiService.addResponseInterceptor((response) => {
  if (response.status === 401) {
    // Handle unauthorized access
    localStorage.removeItem('authToken');
    window.location.href = '/login';
  }
  return response;
});

// Error interceptor for logging
const removeLogInterceptor = apiService.addErrorInterceptor((error) => {
  console.error('API Error:', error);
  // Send error to logging service
  return error;
});
```

#### Making Requests

```typescript
// GET request
const users = await apiService.get<User[]>('/users');

// POST request
const newUser = await apiService.post<User>('/users', {
  username: 'johndoe',
  email: 'john@example.com'
});

// PUT request
const updatedUser = await apiService.put<User>(`/users/${userId}`, {
  full_name: 'John Smith'
});

// DELETE request
await apiService.delete(`/users/${userId}`);

// File upload
const file = document.getElementById('fileInput').files[0];
const uploadResult = await apiService.uploadFile<UploadResponse>('/upload', file);

// File download
await apiService.downloadFile('/download/report.pdf', 'report.pdf');
```

### UserService Class

Service for user-related API operations.

```typescript
import { userService } from './services/apiService';

// Get all users with pagination
const users = await userService.getAllUsers(1, 10);

// Get user by ID
const user = await userService.getUserById('123');

// Create new user
const newUser = await userService.createUser({
  username: 'johndoe',
  email: 'john@example.com',
  full_name: 'John Doe',
  password: 'securepassword123'
});

// Update user
const updatedUser = await userService.updateUser('123', {
  full_name: 'John Smith',
  is_active: false
});

// Delete user
await userService.deleteUser('123');

// Search users
const searchResults = await userService.searchUsers('john', {
  is_active: true
});
```

### TaskService Class

Service for task-related API operations.

```typescript
import { taskService } from './services/apiService';

// Get tasks with filtering
const tasks = await taskService.getTasks({
  status: 'pending',
  priority: 'high',
  page: 1,
  limit: 10
});

// Get task by ID
const task = await taskService.getTaskById('456');

// Create new task
const newTask = await taskService.createTask({
  title: 'Complete project documentation',
  description: 'Write comprehensive API documentation',
  priority: 'high',
  due_date: '2023-12-15'
});

// Update task
const updatedTask = await taskService.updateTask('456', {
  status: 'completed',
  priority: 'low'
});

// Complete task
await taskService.completeTask('456');

// Delete task
await taskService.deleteTask('456');
```

## Utility Functions

### String Utilities

```typescript
import { StringUtils } from './utils/stringUtils';

// Generate random string
const randomString = StringUtils.generate_random_string(12);
const randomStringWithSymbols = StringUtils.generate_random_string(12, true);

// Create URL-friendly slug
const slug = StringUtils.slugify("Hello World! 123");
// Returns: "hello-world-123"

// Truncate text
const truncated = StringUtils.truncate_text("This is a long text", 20);
// Returns: "This is a long text"
```

### Date Utilities

```typescript
import { DateTimeUtils } from './utils/dateTimeUtils';

// Format datetime
const formatted = DateTimeUtils.format_datetime(new Date());
// Returns: "2023-12-07 14:30:45"

// Get time ago
const timeAgo = DateTimeUtils.time_ago(new Date(Date.now() - 2 * 60 * 60 * 1000));
// Returns: "2 hours ago"

// Check if weekend
const isWeekend = DateTimeUtils.is_weekend(new Date());
// Returns: true/false
```

### Validation Utilities

```typescript
import { ValidationUtils } from './utils/validationUtils';

// Validate email
const isValidEmail = ValidationUtils.is_valid_email("user@example.com");
// Returns: true

// Validate phone
const isValidPhone = ValidationUtils.is_valid_phone("+1-555-123-4567");
// Returns: true

// Validate URL
const isValidUrl = ValidationUtils.is_valid_url("https://example.com");
// Returns: true
```

### Data Utilities

```typescript
import { DataUtils } from './utils/dataUtils';

// Flatten nested object
const flattened = DataUtils.flatten_dict({
  user: {
    name: 'John',
    address: {
      city: 'New York'
    }
  }
});
// Returns: { 'user.name': 'John', 'user.address.city': 'New York' }

// Group by property
const grouped = DataUtils.group_by([
  { name: 'Alice', age: 25 },
  { name: 'Bob', age: 25 },
  { name: 'Charlie', age: 30 }
], 'age');
// Returns: { 25: [...], 30: [...] }

// Remove duplicates
const unique = DataUtils.remove_duplicates([1, 2, 2, 3, 3, 3]);
// Returns: [1, 2, 3]
```

## Styling Guide

### CSS Custom Properties

The components use CSS custom properties for easy theming:

```css
:root {
  --primary-color: #007bff;
  --secondary-color: #6c757d;
  --success-color: #28a745;
  --danger-color: #dc3545;
  --warning-color: #ffc107;
  --info-color: #17a2b8;
  
  --border-radius: 8px;
  --box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  --transition: all 0.2s ease-in-out;
}
```

### Responsive Design

Components are built with mobile-first responsive design:

```css
/* Mobile first */
.user-card {
  padding: 0.75rem;
}

/* Tablet and up */
@media (min-width: 768px) {
  .user-card {
    padding: 1rem;
  }
}

/* Desktop and up */
@media (min-width: 1024px) {
  .user-card {
    padding: 1.5rem;
  }
}
```

### Dark Mode Support

Components automatically support dark mode:

```css
@media (prefers-color-scheme: dark) {
  .user-card {
    background: #2d3748;
    border-color: #4a5568;
    color: #e2e8f0;
  }
}
```

## Best Practices

### Component Design

1. **Single Responsibility**: Each component should have one clear purpose
2. **Props Interface**: Always define TypeScript interfaces for props
3. **Default Props**: Provide sensible defaults for optional props
4. **Error Boundaries**: Wrap components in error boundaries for production
5. **Accessibility**: Include ARIA labels and keyboard navigation

### Hook Usage

1. **Custom Hooks**: Extract reusable logic into custom hooks
2. **Dependency Arrays**: Always include proper dependencies in useEffect
3. **Cleanup**: Clean up subscriptions and timers in useEffect cleanup
4. **Error Handling**: Implement proper error handling in hooks
5. **Loading States**: Always handle loading and error states

### API Integration

1. **Service Layer**: Use service classes for API operations
2. **Error Handling**: Implement consistent error handling
3. **Caching**: Use appropriate caching strategies
4. **Optimistic Updates**: Implement optimistic updates for better UX
5. **Retry Logic**: Include retry logic for network requests

### Performance

1. **Memoization**: Use React.memo for expensive components
2. **useMemo/useCallback**: Memoize expensive calculations and functions
3. **Lazy Loading**: Implement lazy loading for large datasets
4. **Virtual Scrolling**: Use virtual scrolling for long lists
5. **Bundle Splitting**: Split code into smaller chunks

### Testing

1. **Unit Tests**: Write unit tests for all components and hooks
2. **Integration Tests**: Test component interactions
3. **E2E Tests**: Test complete user workflows
4. **Mock APIs**: Mock API calls in tests
5. **Accessibility Tests**: Test accessibility features

This comprehensive guide covers all the components, hooks, and utilities in the application. For more specific examples and advanced usage patterns, refer to the individual source files and their inline documentation.