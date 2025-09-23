# Comprehensive API Documentation

This repository contains a comprehensive example project demonstrating various APIs, functions, and components with detailed documentation. The project includes:

- **FastAPI Backend**: RESTful API with authentication, validation, and error handling
- **React/TypeScript Frontend**: Reusable components and custom hooks
- **Utility Libraries**: Helper functions, decorators, and service layers
- **Documentation**: Complete API reference with examples and usage instructions

## Table of Contents

- [Backend API Documentation](#backend-api-documentation)
  - [FastAPI Application](#fastapi-application)
  - [Data Models](#data-models)
  - [API Endpoints](#api-endpoints)
  - [Utility Functions](#utility-functions)
- [Frontend Documentation](#frontend-documentation)
  - [React Components](#react-components)
  - [Custom Hooks](#custom-hooks)
  - [Service Layer](#service-layer)
- [Getting Started](#getting-started)
- [Examples](#examples)
- [Contributing](#contributing)

## Backend API Documentation

### FastAPI Application

The main FastAPI application (`src/api/main.py`) provides a comprehensive REST API with the following features:

- **Authentication**: Bearer token-based authentication
- **Data Validation**: Pydantic models with custom validators
- **Error Handling**: Structured error responses
- **CORS Support**: Cross-origin resource sharing
- **Logging**: Comprehensive request/response logging
- **Documentation**: Auto-generated OpenAPI/Swagger docs

#### Key Features

- **User Management**: Complete CRUD operations for users
- **Task Management**: Task creation, updates, and filtering
- **Pagination**: Built-in pagination support
- **Filtering**: Query parameter-based filtering
- **Status Codes**: Proper HTTP status code usage
- **Response Format**: Consistent API response structure

### Data Models

#### User Model

```python
class User(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    username: str = Field(..., min_length=3, max_length=50)
    email: str = Field(...)
    full_name: Optional[str] = Field(None, max_length=100)
    is_active: bool = Field(True)
    created_at: datetime = Field(default_factory=datetime.utcnow)
```

**Fields:**
- `id`: Unique user identifier (auto-generated UUID)
- `username`: Username (3-50 characters, alphanumeric with underscores/hyphens)
- `email`: Email address (validated format)
- `full_name`: Optional full name (max 100 characters)
- `is_active`: Account status (default: True)
- `created_at`: Account creation timestamp

**Validators:**
- Email format validation
- Username format validation (alphanumeric, underscores, hyphens only)

#### Task Model

```python
class Task(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = Field(None, max_length=1000)
    status: str = Field("pending")
    priority: str = Field("medium")
    due_date: Optional[date] = Field(None)
    user_id: str = Field(...)
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)
```

**Fields:**
- `id`: Unique task identifier (auto-generated UUID)
- `title`: Task title (1-200 characters)
- `description`: Optional task description (max 1000 characters)
- `status`: Task status (pending, in_progress, completed)
- `priority`: Task priority (low, medium, high)
- `due_date`: Optional due date
- `user_id`: Owner user ID
- `created_at`: Task creation timestamp
- `updated_at`: Last update timestamp

**Validators:**
- Status validation (must be one of: pending, in_progress, completed)
- Priority validation (must be one of: low, medium, high)

### API Endpoints

#### Authentication

All endpoints (except health check and root) require authentication via Bearer token.

**Header:**
```
Authorization: Bearer demo-token
```

#### User Endpoints

##### Create User
```http
POST /users
Content-Type: application/json

{
  "username": "johndoe",
  "email": "john@example.com",
  "full_name": "John Doe",
  "password": "securepassword123"
}
```

**Response:**
```json
{
  "success": true,
  "message": "User created successfully",
  "data": {
    "id": "123e4567-e89b-12d3-a456-426614174000",
    "username": "johndoe",
    "email": "john@example.com",
    "full_name": "John Doe",
    "is_active": true,
    "created_at": "2023-12-07T14:30:45.123456"
  },
  "timestamp": "2023-12-07T14:30:45.123456"
}
```

##### Get Users (Paginated)
```http
GET /users?skip=0&limit=10
Authorization: Bearer demo-token
```

**Response:**
```json
{
  "success": true,
  "message": "Retrieved 5 users",
  "data": {
    "users": [...],
    "total": 25,
    "skip": 0,
    "limit": 10
  },
  "timestamp": "2023-12-07T14:30:45.123456"
}
```

##### Get User by ID
```http
GET /users/{user_id}
Authorization: Bearer demo-token
```

##### Update User
```http
PUT /users/{user_id}
Authorization: Bearer demo-token
Content-Type: application/json

{
  "full_name": "John Smith",
  "is_active": false
}
```

##### Delete User
```http
DELETE /users/{user_id}
Authorization: Bearer demo-token
```

#### Task Endpoints

##### Create Task
```http
POST /tasks
Authorization: Bearer demo-token
Content-Type: application/json

{
  "title": "Complete project documentation",
  "description": "Write comprehensive API documentation",
  "priority": "high",
  "due_date": "2023-12-15"
}
```

##### Get Tasks (with Filtering)
```http
GET /tasks?status=completed&priority=high&skip=0&limit=10
Authorization: Bearer demo-token
```

**Query Parameters:**
- `status`: Filter by task status (pending, in_progress, completed)
- `priority`: Filter by priority (low, medium, high)
- `skip`: Number of tasks to skip (pagination)
- `limit`: Maximum number of tasks to return

##### Update Task
```http
PUT /tasks/{task_id}
Authorization: Bearer demo-token
Content-Type: application/json

{
  "status": "completed",
  "priority": "low"
}
```

##### Delete Task
```http
DELETE /tasks/{task_id}
Authorization: Bearer demo-token
```

#### System Endpoints

##### Health Check
```http
GET /health
```

**Response:**
```json
{
  "success": true,
  "message": "API is healthy",
  "data": {
    "status": "healthy",
    "timestamp": "2023-12-07T14:30:45.123456"
  },
  "timestamp": "2023-12-07T14:30:45.123456"
}
```

##### API Information
```http
GET /
```

**Response:**
```json
{
  "success": true,
  "message": "Welcome to the Comprehensive API Documentation Example",
  "data": {
    "version": "1.0.0",
    "docs": "/docs",
    "redoc": "/redoc"
  },
  "timestamp": "2023-12-07T14:30:45.123456"
}
```

### Utility Functions

The `src/api/utils.py` module provides comprehensive utility functions organized into classes:

#### Decorators

##### @timing_decorator
Measures and logs function execution time.

```python
@timing_decorator
def slow_function():
    time.sleep(1)
    return "Done"
```

##### @retry_on_exception
Retries function execution on specific exceptions.

```python
@retry_on_exception(max_retries=3, delay=2.0, exceptions=(ConnectionError,))
def unreliable_network_call():
    # This will retry up to 3 times on ConnectionError
    pass
```

##### @cache_result
Caches function results for a specified time.

```python
@cache_result(ttl_seconds=600)
def expensive_calculation(data):
    # This result will be cached for 10 minutes
    return complex_calculation(data)
```

#### StringUtils Class

##### generate_random_string
```python
# Generate 8-character random string
random_str = StringUtils.generate_random_string(8)

# Generate 10-character string with symbols
random_str = StringUtils.generate_random_string(10, include_symbols=True)
```

##### slugify
```python
slug = StringUtils.slugify("Hello World! 123")
# Returns: "hello-world-123"
```

##### truncate_text
```python
truncated = StringUtils.truncate_text("This is a long text", 10)
# Returns: "This is a..."
```

#### HashUtils Class

##### hash_password
```python
hashed, salt = HashUtils.hash_password("mypassword")
```

##### verify_password
```python
is_valid = HashUtils.verify_password("mypassword", hashed, salt)
```

##### generate_hash
```python
hash_value = HashUtils.generate_hash("hello world", algorithm="sha256")
```

#### DateTimeUtils Class

##### format_datetime
```python
formatted = DateTimeUtils.format_datetime(datetime.now())
# Returns: "2023-12-07 14:30:45"
```

##### time_ago
```python
time_diff = DateTimeUtils.time_ago(datetime.now() - timedelta(hours=2))
# Returns: "2 hours ago"
```

##### is_weekend
```python
is_weekend = DateTimeUtils.is_weekend(datetime(2023, 12, 9))  # Saturday
# Returns: True
```

#### ValidationUtils Class

##### is_valid_email
```python
is_valid = ValidationUtils.is_valid_email("user@example.com")
# Returns: True
```

##### is_valid_phone
```python
is_valid = ValidationUtils.is_valid_phone("+1-555-123-4567")
# Returns: True
```

##### is_valid_url
```python
is_valid = ValidationUtils.is_valid_url("https://example.com")
# Returns: True
```

#### DataUtils Class

##### flatten_dict
```python
flattened = DataUtils.flatten_dict({'a': {'b': 1, 'c': 2}})
# Returns: {'a.b': 1, 'a.c': 2}
```

##### group_by
```python
items = [{'name': 'Alice', 'age': 25}, {'name': 'Bob', 'age': 25}]
grouped = DataUtils.group_by(items, 'age')
# Returns: {25: [{'name': 'Alice', 'age': 25}, {'name': 'Bob', 'age': 25}]}
```

##### remove_duplicates
```python
unique_items = DataUtils.remove_duplicates([1, 2, 2, 3, 3, 3])
# Returns: [1, 2, 3]
```

#### ConfigUtils Class

##### get_env_var
```python
db_url = ConfigUtils.get_env_var('DATABASE_URL', default='sqlite:///app.db')
```

##### get_bool_env_var
```python
debug_mode = ConfigUtils.get_bool_env_var('DEBUG', default=False)
```

#### ErrorUtils Class

##### safe_execute
```python
success, result, error = ErrorUtils.safe_execute(int, "123")
if success:
    print(f"Result: {result}")
else:
    print(f"Error: {error}")
```

##### format_exception
```python
formatted = ErrorUtils.format_exception(ValueError("Invalid input"))
# Returns: "ValueError: Invalid input"
```

## Frontend Documentation

### React Components

#### UserCard Component

A reusable component for displaying user information in a card format.

**Location:** `src/components/UserCard.tsx`

**Props:**
- `user`: User data to display
- `variant`: Display mode ('default' | 'compact' | 'detailed')
- `showActions`: Whether to show action buttons
- `clickable`: Whether the card is clickable
- `onClick`: Custom click handler
- `onEdit`: Edit action handler
- `onDelete`: Delete action handler
- `className`: Additional CSS classes
- `loading`: Loading state

**Example Usage:**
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

<UserCard 
  user={user}
  variant="detailed"
  showActions={true}
  onEdit={(user) => console.log('Edit user:', user)}
  onDelete={(user) => console.log('Delete user:', user)}
/>
```

**Features:**
- Multiple display variants (default, compact, detailed)
- Interactive actions (edit, delete)
- Loading skeleton
- Responsive design
- Dark mode support
- Accessibility features (ARIA labels, keyboard navigation)

### Custom Hooks

#### useApi Hook

**Location:** `src/hooks/useApi.ts`

A comprehensive hook for API data fetching with caching, error handling, and retry logic.

**Parameters:**
- `url`: API endpoint URL
- `options`: Configuration options

**Options:**
- `immediate`: Whether to fetch immediately on mount (default: true)
- `cacheTime`: Cache duration in milliseconds (default: 300000)
- `retry`: Retry configuration (attempts, delay)
- `timeout`: Request timeout in milliseconds (default: 10000)
- `headers`: Custom headers
- `transform`: Data transformation function

**Returns:**
- `data`: Fetched data
- `loading`: Loading state
- `error`: Error information
- `refetch`: Function to refetch data
- `mutate`: Function for optimistic updates
- `reset`: Function to reset state

**Example Usage:**
```tsx
import { useApi } from './hooks/useApi';

const { data, loading, error, refetch } = useApi<User[]>('/api/users', {
  immediate: true,
  cacheTime: 300000, // 5 minutes
  retry: { attempts: 3, delay: 1000 }
});

if (loading) return <div>Loading...</div>;
if (error) return <div>Error: {error.message}</div>;
return <div>{data?.map(user => <div key={user.id}>{user.name}</div>)}</div>;
```

#### useApiMutation Hook

For API mutations (POST, PUT, DELETE).

**Example Usage:**
```tsx
const { mutate, loading, error } = useApiMutation<User>('/api/users', {
  method: 'POST',
  onSuccess: (data) => console.log('User created:', data),
  onError: (error) => console.error('Error:', error)
});

const handleSubmit = (userData) => {
  mutate(userData);
};
```

#### usePaginatedApi Hook

For paginated data fetching.

**Example Usage:**
```tsx
const {
  data,
  loading,
  error,
  hasNextPage,
  hasPreviousPage,
  loadNextPage,
  loadPreviousPage,
  goToPage
} = usePaginatedApi<User>('/api/users', {
  pageSize: 10,
  immediate: true
});
```

#### useWebSocket Hook

For real-time data with WebSocket connections.

**Example Usage:**
```tsx
const { data, connected, error, send } = useWebSocket<Message>('ws://localhost:8080/ws', {
  onMessage: (message) => console.log('Received:', message),
  onConnect: () => console.log('Connected'),
  onDisconnect: () => console.log('Disconnected')
});
```

### Service Layer

#### ApiService Class

**Location:** `src/services/apiService.ts`

A centralized service for HTTP requests with interceptors and error handling.

**Features:**
- Request/response interceptors
- Automatic retry logic
- Timeout handling
- Error transformation
- File upload/download support

**Example Usage:**
```typescript
import { ApiService } from './services/apiService';

const apiService = new ApiService({
  baseUrl: 'https://api.example.com',
  timeout: 10000,
  defaultHeaders: {
    'Content-Type': 'application/json'
  }
});

// Add interceptors
apiService.addRequestInterceptor((config) => {
  config.headers.Authorization = `Bearer ${getToken()}`;
  return config;
});

// Make requests
const users = await apiService.get<User[]>('/users');
const newUser = await apiService.post<User>('/users', userData);
```

#### UserService Class

Service for user-related API operations.

**Methods:**
- `getAllUsers(page, limit)`: Get paginated users
- `getUserById(id)`: Get user by ID
- `createUser(userData)`: Create new user
- `updateUser(id, userData)`: Update user
- `deleteUser(id)`: Delete user
- `searchUsers(query, filters)`: Search users

#### TaskService Class

Service for task-related API operations.

**Methods:**
- `getTasks(filters)`: Get tasks with filtering
- `getTaskById(id)`: Get task by ID
- `createTask(taskData)`: Create new task
- `updateTask(id, taskData)`: Update task
- `deleteTask(id)`: Delete task
- `completeTask(id)`: Mark task as completed

## Getting Started

### Prerequisites

- Python 3.8+
- Node.js 16+
- npm or yarn

### Backend Setup

1. Install Python dependencies:
```bash
pip install -r requirements.txt
```

2. Run the FastAPI server:
```bash
cd src/api
python main.py
```

The API will be available at `http://localhost:8000`
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

### Frontend Setup

1. Install Node.js dependencies:
```bash
npm install
```

2. Start the development server:
```bash
npm run dev
```

The frontend will be available at `http://localhost:3000`

## Examples

### Complete User Management Flow

#### Backend (Python)
```python
from src.api.main import app
from src.api.utils import StringUtils, HashUtils

# Create user with validation
user_data = {
    "username": "johndoe",
    "email": "john@example.com",
    "full_name": "John Doe",
    "password": "securepassword123"
}

# Hash password
hashed_password, salt = HashUtils.hash_password(user_data["password"])

# Generate random username if needed
if not user_data["username"]:
    user_data["username"] = StringUtils.generate_random_string(8)
```

#### Frontend (React/TypeScript)
```tsx
import { useApi, useApiMutation } from './hooks/useApi';
import { UserCard } from './components/UserCard';

function UserManagement() {
  const { data: users, loading, error, refetch } = useApi<User[]>('/api/users');
  const { mutate: createUser, loading: creating } = useApiMutation<User>('/api/users', {
    method: 'POST',
    onSuccess: () => refetch()
  });

  const handleCreateUser = (userData: any) => {
    createUser(userData);
  };

  if (loading) return <div>Loading users...</div>;
  if (error) return <div>Error: {error.message}</div>;

  return (
    <div>
      {users?.map(user => (
        <UserCard
          key={user.id}
          user={user}
          variant="detailed"
          showActions={true}
          onEdit={(user) => console.log('Edit:', user)}
          onDelete={(user) => console.log('Delete:', user)}
        />
      ))}
    </div>
  );
}
```

### Error Handling Example

```tsx
import { useApi } from './hooks/useApi';
import { ErrorUtils } from './services/apiService';

function DataComponent() {
  const { data, loading, error, refetch } = useApi('/api/data', {
    retry: { attempts: 3, delay: 1000 },
    onError: (error) => {
      // Custom error handling
      console.error('API Error:', ErrorUtils.format_exception(error));
    }
  });

  const handleRetry = () => {
    refetch();
  };

  if (error) {
    return (
      <div className="error-container">
        <h3>Error Loading Data</h3>
        <p>{error.message}</p>
        <button onClick={handleRetry}>Retry</button>
      </div>
    );
  }

  return <div>{/* Render data */}</div>;
}
```

### Real-time Updates Example

```tsx
import { useWebSocket } from './hooks/useApi';

function RealTimeComponent() {
  const { data, connected, error, send } = useWebSocket<Message>('ws://localhost:8080/ws', {
    onMessage: (message) => {
      console.log('New message:', message);
      // Update UI with new data
    },
    onConnect: () => {
      console.log('Connected to WebSocket');
    },
    onDisconnect: () => {
      console.log('Disconnected from WebSocket');
    }
  });

  const sendMessage = (text: string) => {
    send({ type: 'message', content: text, timestamp: Date.now() });
  };

  return (
    <div>
      <div>Status: {connected ? 'Connected' : 'Disconnected'}</div>
      {error && <div>Error: {error}</div>}
      <button onClick={() => sendMessage('Hello!')}>
        Send Message
      </button>
    </div>
  );
}
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Update documentation
6. Submit a pull request

### Code Style

- **Python**: Follow PEP 8 guidelines
- **TypeScript**: Use ESLint configuration
- **Documentation**: Update relevant docs for new features

### Testing

- Backend: Use pytest for Python tests
- Frontend: Use Jest and React Testing Library
- API: Test all endpoints with various scenarios

---

This documentation provides a comprehensive overview of all APIs, functions, and components in the project. For more specific details, refer to the individual source files and their inline documentation.