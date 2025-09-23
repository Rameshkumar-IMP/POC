# API Reference

This document provides a complete reference for all API endpoints, including request/response schemas, status codes, and error handling.

## Base URL

```
http://localhost:8000
```

## Authentication

All endpoints (except `/` and `/health`) require Bearer token authentication.

**Header:**
```
Authorization: Bearer demo-token
```

## Response Format

All API responses follow this standard format:

```json
{
  "success": boolean,
  "message": string,
  "data": any,
  "timestamp": string
}
```

## Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Request successful |
| 201 | Created - Resource created successfully |
| 400 | Bad Request - Invalid request data |
| 401 | Unauthorized - Authentication required |
| 403 | Forbidden - Access denied |
| 404 | Not Found - Resource not found |
| 422 | Unprocessable Entity - Validation error |
| 500 | Internal Server Error - Server error |

## Error Response Format

```json
{
  "detail": string,
  "status_code": number
}
```

## Endpoints

### System Endpoints

#### GET /

Get API information and welcome message.

**Request:**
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

#### GET /health

Health check endpoint for monitoring.

**Request:**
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

### User Endpoints

#### POST /users

Create a new user.

**Request:**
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

**Request Schema:**
```json
{
  "username": {
    "type": "string",
    "minLength": 3,
    "maxLength": 50,
    "pattern": "^[a-zA-Z0-9_-]+$",
    "description": "Username (3-50 characters, alphanumeric with underscores/hyphens)"
  },
  "email": {
    "type": "string",
    "format": "email",
    "description": "User email address"
  },
  "full_name": {
    "type": "string",
    "maxLength": 100,
    "nullable": true,
    "description": "User's full name"
  },
  "password": {
    "type": "string",
    "minLength": 8,
    "description": "Password (minimum 8 characters)"
  }
}
```

**Response (201 Created):**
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

**Error Responses:**
- `400 Bad Request`: Username or email already exists
- `422 Unprocessable Entity`: Validation error

#### GET /users

Get a list of users with pagination.

**Request:**
```http
GET /users?skip=0&limit=10
Authorization: Bearer demo-token
```

**Query Parameters:**
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| skip | integer | 0 | Number of users to skip |
| limit | integer | 100 | Maximum number of users to return |

**Response:**
```json
{
  "success": true,
  "message": "Retrieved 5 users",
  "data": {
    "users": [
      {
        "id": "123e4567-e89b-12d3-a456-426614174000",
        "username": "johndoe",
        "email": "john@example.com",
        "full_name": "John Doe",
        "is_active": true,
        "created_at": "2023-12-07T14:30:45.123456"
      }
    ],
    "total": 25,
    "skip": 0,
    "limit": 10
  },
  "timestamp": "2023-12-07T14:30:45.123456"
}
```

#### GET /users/{user_id}

Get a specific user by ID.

**Request:**
```http
GET /users/123e4567-e89b-12d3-a456-426614174000
Authorization: Bearer demo-token
```

**Path Parameters:**
| Parameter | Type | Description |
|-----------|------|-------------|
| user_id | string | User UUID |

**Response:**
```json
{
  "success": true,
  "message": "User retrieved successfully",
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

**Error Responses:**
- `404 Not Found`: User not found

#### PUT /users/{user_id}

Update a user's information.

**Request:**
```http
PUT /users/123e4567-e89b-12d3-a456-426614174000
Authorization: Bearer demo-token
Content-Type: application/json

{
  "full_name": "John Smith",
  "is_active": false
}
```

**Request Schema:**
```json
{
  "username": {
    "type": "string",
    "minLength": 3,
    "maxLength": 50,
    "nullable": true
  },
  "email": {
    "type": "string",
    "format": "email",
    "nullable": true
  },
  "full_name": {
    "type": "string",
    "maxLength": 100,
    "nullable": true
  },
  "is_active": {
    "type": "boolean",
    "nullable": true
  }
}
```

**Response:**
```json
{
  "success": true,
  "message": "User updated successfully",
  "data": {
    "id": "123e4567-e89b-12d3-a456-426614174000",
    "username": "johndoe",
    "email": "john@example.com",
    "full_name": "John Smith",
    "is_active": false,
    "created_at": "2023-12-07T14:30:45.123456"
  },
  "timestamp": "2023-12-07T14:30:45.123456"
}
```

#### DELETE /users/{user_id}

Delete a user.

**Request:**
```http
DELETE /users/123e4567-e89b-12d3-a456-426614174000
Authorization: Bearer demo-token
```

**Response:**
```json
{
  "success": true,
  "message": "User deleted successfully",
  "data": {
    "deleted_user_id": "123e4567-e89b-12d3-a456-426614174000",
    "deleted_tasks": 5
  },
  "timestamp": "2023-12-07T14:30:45.123456"
}
```

### Task Endpoints

#### POST /tasks

Create a new task for the current user.

**Request:**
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

**Request Schema:**
```json
{
  "title": {
    "type": "string",
    "minLength": 1,
    "maxLength": 200,
    "description": "Task title"
  },
  "description": {
    "type": "string",
    "maxLength": 1000,
    "nullable": true,
    "description": "Task description"
  },
  "priority": {
    "type": "string",
    "enum": ["low", "medium", "high"],
    "default": "medium",
    "description": "Task priority"
  },
  "due_date": {
    "type": "string",
    "format": "date",
    "nullable": true,
    "description": "Task due date (YYYY-MM-DD)"
  }
}
```

**Response (201 Created):**
```json
{
  "success": true,
  "message": "Task created successfully",
  "data": {
    "id": "456e7890-e89b-12d3-a456-426614174001",
    "title": "Complete project documentation",
    "description": "Write comprehensive API documentation",
    "status": "pending",
    "priority": "high",
    "due_date": "2023-12-15",
    "user_id": "demo-user-id",
    "created_at": "2023-12-07T14:30:45.123456",
    "updated_at": "2023-12-07T14:30:45.123456"
  },
  "timestamp": "2023-12-07T14:30:45.123456"
}
```

#### GET /tasks

Get tasks for the current user with optional filtering.

**Request:**
```http
GET /tasks?status=completed&priority=high&skip=0&limit=10
Authorization: Bearer demo-token
```

**Query Parameters:**
| Parameter | Type | Description |
|-----------|------|-------------|
| status | string | Filter by task status (pending, in_progress, completed) |
| priority | string | Filter by priority (low, medium, high) |
| skip | integer | Number of tasks to skip |
| limit | integer | Maximum number of tasks to return |

**Response:**
```json
{
  "success": true,
  "message": "Retrieved 3 tasks",
  "data": {
    "tasks": [
      {
        "id": "456e7890-e89b-12d3-a456-426614174001",
        "title": "Complete project documentation",
        "description": "Write comprehensive API documentation",
        "status": "completed",
        "priority": "high",
        "due_date": "2023-12-15",
        "user_id": "demo-user-id",
        "created_at": "2023-12-07T14:30:45.123456",
        "updated_at": "2023-12-07T15:30:45.123456"
      }
    ],
    "total": 8,
    "skip": 0,
    "limit": 10,
    "filters": {
      "status": "completed",
      "priority": "high"
    }
  },
  "timestamp": "2023-12-07T14:30:45.123456"
}
```

#### GET /tasks/{task_id}

Get a specific task by ID.

**Request:**
```http
GET /tasks/456e7890-e89b-12d3-a456-426614174001
Authorization: Bearer demo-token
```

**Response:**
```json
{
  "success": true,
  "message": "Task retrieved successfully",
  "data": {
    "id": "456e7890-e89b-12d3-a456-426614174001",
    "title": "Complete project documentation",
    "description": "Write comprehensive API documentation",
    "status": "completed",
    "priority": "high",
    "due_date": "2023-12-15",
    "user_id": "demo-user-id",
    "created_at": "2023-12-07T14:30:45.123456",
    "updated_at": "2023-12-07T15:30:45.123456"
  },
  "timestamp": "2023-12-07T14:30:45.123456"
}
```

**Error Responses:**
- `404 Not Found`: Task not found
- `403 Forbidden`: Task belongs to another user

#### PUT /tasks/{task_id}

Update a task.

**Request:**
```http
PUT /tasks/456e7890-e89b-12d3-a456-426614174001
Authorization: Bearer demo-token
Content-Type: application/json

{
  "status": "completed",
  "priority": "low"
}
```

**Request Schema:**
```json
{
  "title": {
    "type": "string",
    "minLength": 1,
    "maxLength": 200,
    "nullable": true
  },
  "description": {
    "type": "string",
    "maxLength": 1000,
    "nullable": true
  },
  "status": {
    "type": "string",
    "enum": ["pending", "in_progress", "completed"],
    "nullable": true
  },
  "priority": {
    "type": "string",
    "enum": ["low", "medium", "high"],
    "nullable": true
  },
  "due_date": {
    "type": "string",
    "format": "date",
    "nullable": true
  }
}
```

**Response:**
```json
{
  "success": true,
  "message": "Task updated successfully",
  "data": {
    "id": "456e7890-e89b-12d3-a456-426614174001",
    "title": "Complete project documentation",
    "description": "Write comprehensive API documentation",
    "status": "completed",
    "priority": "low",
    "due_date": "2023-12-15",
    "user_id": "demo-user-id",
    "created_at": "2023-12-07T14:30:45.123456",
    "updated_at": "2023-12-07T16:30:45.123456"
  },
  "timestamp": "2023-12-07T14:30:45.123456"
}
```

#### DELETE /tasks/{task_id}

Delete a task.

**Request:**
```http
DELETE /tasks/456e7890-e89b-12d3-a456-426614174001
Authorization: Bearer demo-token
```

**Response:**
```json
{
  "success": true,
  "message": "Task deleted successfully",
  "data": {
    "deleted_task_id": "456e7890-e89b-12d3-a456-426614174001"
  },
  "timestamp": "2023-12-07T14:30:45.123456"
}
```

## Data Models

### User Model

```json
{
  "id": "string (UUID)",
  "username": "string (3-50 chars, alphanumeric + _-)",
  "email": "string (valid email format)",
  "full_name": "string (max 100 chars, nullable)",
  "is_active": "boolean (default: true)",
  "created_at": "string (ISO 8601 datetime)"
}
```

### Task Model

```json
{
  "id": "string (UUID)",
  "title": "string (1-200 chars)",
  "description": "string (max 1000 chars, nullable)",
  "status": "string (pending|in_progress|completed, default: pending)",
  "priority": "string (low|medium|high, default: medium)",
  "due_date": "string (YYYY-MM-DD, nullable)",
  "user_id": "string (UUID)",
  "created_at": "string (ISO 8601 datetime)",
  "updated_at": "string (ISO 8601 datetime)"
}
```

## Rate Limiting

Currently, no rate limiting is implemented. In production, consider implementing rate limiting to prevent abuse.

## CORS

CORS is enabled for all origins. In production, configure CORS to allow only specific domains.

## WebSocket Support

WebSocket endpoints are not implemented in this version but can be added for real-time features.

## SDKs and Libraries

### Python

```python
import requests

# Base URL
BASE_URL = "http://localhost:8000"
HEADERS = {"Authorization": "Bearer demo-token"}

# Create user
response = requests.post(
    f"{BASE_URL}/users",
    json={
        "username": "johndoe",
        "email": "john@example.com",
        "full_name": "John Doe",
        "password": "securepassword123"
    }
)

# Get users
response = requests.get(f"{BASE_URL}/users", headers=HEADERS)
users = response.json()["data"]["users"]
```

### JavaScript/TypeScript

```typescript
const BASE_URL = "http://localhost:8000";
const headers = { Authorization: "Bearer demo-token" };

// Create user
const createUser = async (userData: any) => {
  const response = await fetch(`${BASE_URL}/users`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(userData)
  });
  return response.json();
};

// Get users
const getUsers = async () => {
  const response = await fetch(`${BASE_URL}/users`, { headers });
  return response.json();
};
```

### cURL Examples

```bash
# Create user
curl -X POST "http://localhost:8000/users" \
  -H "Content-Type: application/json" \
  -d '{
    "username": "johndoe",
    "email": "john@example.com",
    "full_name": "John Doe",
    "password": "securepassword123"
  }'

# Get users
curl -X GET "http://localhost:8000/users" \
  -H "Authorization: Bearer demo-token"

# Create task
curl -X POST "http://localhost:8000/tasks" \
  -H "Authorization: Bearer demo-token" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Complete project documentation",
    "description": "Write comprehensive API documentation",
    "priority": "high",
    "due_date": "2023-12-15"
  }'
```

## Testing

### Postman Collection

Import the following collection for testing:

```json
{
  "info": {
    "name": "Comprehensive API",
    "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
  },
  "variable": [
    {
      "key": "baseUrl",
      "value": "http://localhost:8000"
    },
    {
      "key": "token",
      "value": "demo-token"
    }
  ],
  "item": [
    {
      "name": "Create User",
      "request": {
        "method": "POST",
        "header": [
          {
            "key": "Content-Type",
            "value": "application/json"
          }
        ],
        "body": {
          "mode": "raw",
          "raw": "{\n  \"username\": \"johndoe\",\n  \"email\": \"john@example.com\",\n  \"full_name\": \"John Doe\",\n  \"password\": \"securepassword123\"\n}"
        },
        "url": {
          "raw": "{{baseUrl}}/users",
          "host": ["{{baseUrl}}"],
          "path": ["users"]
        }
      }
    }
  ]
}
```

### Automated Testing

Use the provided test files to run automated tests:

```bash
# Backend tests
pytest tests/

# Frontend tests
npm test
```