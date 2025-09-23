"""
FastAPI Main Application

This module contains the main FastAPI application with comprehensive API endpoints
demonstrating various features including authentication, data validation, and error handling.
"""

from fastapi import FastAPI, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, validator
from typing import List, Optional, Dict, Any
from datetime import datetime, date
import uuid
import logging

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Initialize FastAPI app
app = FastAPI(
    title="Comprehensive API Documentation Example",
    description="A comprehensive example API demonstrating various features and patterns",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Security
security = HTTPBearer()

# Pydantic Models
class User(BaseModel):
    """User model representing a system user."""
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()), description="Unique user identifier")
    username: str = Field(..., min_length=3, max_length=50, description="Username (3-50 characters)")
    email: str = Field(..., description="User email address")
    full_name: Optional[str] = Field(None, max_length=100, description="User's full name")
    is_active: bool = Field(True, description="Whether the user account is active")
    created_at: datetime = Field(default_factory=datetime.utcnow, description="Account creation timestamp")
    
    @validator('email')
    def validate_email(cls, v):
        """Validate email format."""
        if '@' not in v:
            raise ValueError('Invalid email format')
        return v.lower()
    
    @validator('username')
    def validate_username(cls, v):
        """Validate username format."""
        if not v.replace('_', '').replace('-', '').isalnum():
            raise ValueError('Username can only contain letters, numbers, underscores, and hyphens')
        return v.lower()

class UserCreate(BaseModel):
    """Model for creating a new user."""
    
    username: str = Field(..., min_length=3, max_length=50)
    email: str = Field(...)
    full_name: Optional[str] = Field(None, max_length=100)
    password: str = Field(..., min_length=8, description="Password must be at least 8 characters")

class UserUpdate(BaseModel):
    """Model for updating user information."""
    
    username: Optional[str] = Field(None, min_length=3, max_length=50)
    email: Optional[str] = Field(None)
    full_name: Optional[str] = Field(None, max_length=100)
    is_active: Optional[bool] = Field(None)

class Task(BaseModel):
    """Task model representing a user task."""
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str = Field(..., min_length=1, max_length=200, description="Task title")
    description: Optional[str] = Field(None, max_length=1000, description="Task description")
    status: str = Field("pending", description="Task status: pending, in_progress, completed")
    priority: str = Field("medium", description="Task priority: low, medium, high")
    due_date: Optional[date] = Field(None, description="Task due date")
    user_id: str = Field(..., description="ID of the user who owns this task")
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)
    
    @validator('status')
    def validate_status(cls, v):
        """Validate task status."""
        allowed_statuses = ['pending', 'in_progress', 'completed']
        if v not in allowed_statuses:
            raise ValueError(f'Status must be one of: {", ".join(allowed_statuses)}')
        return v
    
    @validator('priority')
    def validate_priority(cls, v):
        """Validate task priority."""
        allowed_priorities = ['low', 'medium', 'high']
        if v not in allowed_priorities:
            raise ValueError(f'Priority must be one of: {", ".join(allowed_priorities)}')
        return v

class TaskCreate(BaseModel):
    """Model for creating a new task."""
    
    title: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = Field(None, max_length=1000)
    priority: str = Field("medium")
    due_date: Optional[date] = Field(None)

class TaskUpdate(BaseModel):
    """Model for updating task information."""
    
    title: Optional[str] = Field(None, min_length=1, max_length=200)
    description: Optional[str] = Field(None, max_length=1000)
    status: Optional[str] = Field(None)
    priority: Optional[str] = Field(None)
    due_date: Optional[date] = Field(None)

class APIResponse(BaseModel):
    """Standard API response model."""
    
    success: bool = Field(..., description="Whether the operation was successful")
    message: str = Field(..., description="Response message")
    data: Optional[Any] = Field(None, description="Response data")
    timestamp: datetime = Field(default_factory=datetime.utcnow, description="Response timestamp")

# In-memory storage (replace with database in production)
users_db: Dict[str, User] = {}
tasks_db: Dict[str, Task] = {}

# Authentication dependency
async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> User:
    """
    Get the current authenticated user.
    
    Args:
        credentials: HTTP Bearer token credentials
        
    Returns:
        User: The authenticated user object
        
    Raises:
        HTTPException: If authentication fails
    """
    # In a real application, you would validate the JWT token here
    # For this example, we'll use a simple token-based approach
    if credentials.credentials != "demo-token":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    # Return a demo user
    demo_user = User(
        id="demo-user-id",
        username="demo_user",
        email="demo@example.com",
        full_name="Demo User"
    )
    return demo_user

# API Endpoints

@app.get("/", response_model=APIResponse)
async def root():
    """
    Root endpoint providing API information.
    
    Returns:
        APIResponse: Welcome message and API information
    """
    return APIResponse(
        success=True,
        message="Welcome to the Comprehensive API Documentation Example",
        data={
            "version": "1.0.0",
            "docs": "/docs",
            "redoc": "/redoc"
        }
    )

@app.get("/health", response_model=APIResponse)
async def health_check():
    """
    Health check endpoint for monitoring.
    
    Returns:
        APIResponse: Health status information
    """
    return APIResponse(
        success=True,
        message="API is healthy",
        data={
            "status": "healthy",
            "timestamp": datetime.utcnow().isoformat()
        }
    )

# User endpoints
@app.post("/users", response_model=APIResponse, status_code=status.HTTP_201_CREATED)
async def create_user(user_data: UserCreate):
    """
    Create a new user.
    
    Args:
        user_data: User creation data
        
    Returns:
        APIResponse: Created user information
        
    Raises:
        HTTPException: If user creation fails
    """
    # Check if username or email already exists
    for existing_user in users_db.values():
        if existing_user.username == user_data.username:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Username already exists"
            )
        if existing_user.email == user_data.email:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email already exists"
            )
    
    # Create new user
    new_user = User(
        username=user_data.username,
        email=user_data.email,
        full_name=user_data.full_name
    )
    
    users_db[new_user.id] = new_user
    
    logger.info(f"Created new user: {new_user.username}")
    
    return APIResponse(
        success=True,
        message="User created successfully",
        data=new_user.dict()
    )

@app.get("/users", response_model=APIResponse)
async def get_users(
    skip: int = 0,
    limit: int = 100,
    current_user: User = Depends(get_current_user)
):
    """
    Get a list of users with pagination.
    
    Args:
        skip: Number of users to skip
        limit: Maximum number of users to return
        current_user: Current authenticated user
        
    Returns:
        APIResponse: List of users
    """
    user_list = list(users_db.values())[skip:skip + limit]
    
    return APIResponse(
        success=True,
        message=f"Retrieved {len(user_list)} users",
        data={
            "users": [user.dict() for user in user_list],
            "total": len(users_db),
            "skip": skip,
            "limit": limit
        }
    )

@app.get("/users/{user_id}", response_model=APIResponse)
async def get_user(
    user_id: str,
    current_user: User = Depends(get_current_user)
):
    """
    Get a specific user by ID.
    
    Args:
        user_id: User ID to retrieve
        current_user: Current authenticated user
        
    Returns:
        APIResponse: User information
        
    Raises:
        HTTPException: If user is not found
    """
    if user_id not in users_db:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    return APIResponse(
        success=True,
        message="User retrieved successfully",
        data=users_db[user_id].dict()
    )

@app.put("/users/{user_id}", response_model=APIResponse)
async def update_user(
    user_id: str,
    user_data: UserUpdate,
    current_user: User = Depends(get_current_user)
):
    """
    Update a user's information.
    
    Args:
        user_id: User ID to update
        user_data: Updated user data
        current_user: Current authenticated user
        
    Returns:
        APIResponse: Updated user information
        
    Raises:
        HTTPException: If user is not found
    """
    if user_id not in users_db:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    user = users_db[user_id]
    update_data = user_data.dict(exclude_unset=True)
    
    for field, value in update_data.items():
        setattr(user, field, value)
    
    logger.info(f"Updated user: {user.username}")
    
    return APIResponse(
        success=True,
        message="User updated successfully",
        data=user.dict()
    )

@app.delete("/users/{user_id}", response_model=APIResponse)
async def delete_user(
    user_id: str,
    current_user: User = Depends(get_current_user)
):
    """
    Delete a user.
    
    Args:
        user_id: User ID to delete
        current_user: Current authenticated user
        
    Returns:
        APIResponse: Deletion confirmation
        
    Raises:
        HTTPException: If user is not found
    """
    if user_id not in users_db:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    username = users_db[user_id].username
    del users_db[user_id]
    
    # Also delete user's tasks
    tasks_to_delete = [task_id for task_id, task in tasks_db.items() if task.user_id == user_id]
    for task_id in tasks_to_delete:
        del tasks_db[task_id]
    
    logger.info(f"Deleted user: {username}")
    
    return APIResponse(
        success=True,
        message="User deleted successfully",
        data={"deleted_user_id": user_id, "deleted_tasks": len(tasks_to_delete)}
    )

# Task endpoints
@app.post("/tasks", response_model=APIResponse, status_code=status.HTTP_201_CREATED)
async def create_task(
    task_data: TaskCreate,
    current_user: User = Depends(get_current_user)
):
    """
    Create a new task for the current user.
    
    Args:
        task_data: Task creation data
        current_user: Current authenticated user
        
    Returns:
        APIResponse: Created task information
    """
    new_task = Task(
        title=task_data.title,
        description=task_data.description,
        priority=task_data.priority,
        due_date=task_data.due_date,
        user_id=current_user.id
    )
    
    tasks_db[new_task.id] = new_task
    
    logger.info(f"Created new task: {new_task.title}")
    
    return APIResponse(
        success=True,
        message="Task created successfully",
        data=new_task.dict()
    )

@app.get("/tasks", response_model=APIResponse)
async def get_tasks(
    skip: int = 0,
    limit: int = 100,
    status_filter: Optional[str] = None,
    priority_filter: Optional[str] = None,
    current_user: User = Depends(get_current_user)
):
    """
    Get tasks for the current user with optional filtering.
    
    Args:
        skip: Number of tasks to skip
        limit: Maximum number of tasks to return
        status_filter: Filter by task status
        priority_filter: Filter by task priority
        current_user: Current authenticated user
        
    Returns:
        APIResponse: List of tasks
    """
    user_tasks = [task for task in tasks_db.values() if task.user_id == current_user.id]
    
    # Apply filters
    if status_filter:
        user_tasks = [task for task in user_tasks if task.status == status_filter]
    
    if priority_filter:
        user_tasks = [task for task in user_tasks if task.priority == priority_filter]
    
    # Apply pagination
    paginated_tasks = user_tasks[skip:skip + limit]
    
    return APIResponse(
        success=True,
        message=f"Retrieved {len(paginated_tasks)} tasks",
        data={
            "tasks": [task.dict() for task in paginated_tasks],
            "total": len(user_tasks),
            "skip": skip,
            "limit": limit,
            "filters": {
                "status": status_filter,
                "priority": priority_filter
            }
        }
    )

@app.get("/tasks/{task_id}", response_model=APIResponse)
async def get_task(
    task_id: str,
    current_user: User = Depends(get_current_user)
):
    """
    Get a specific task by ID.
    
    Args:
        task_id: Task ID to retrieve
        current_user: Current authenticated user
        
    Returns:
        APIResponse: Task information
        
    Raises:
        HTTPException: If task is not found or doesn't belong to user
    """
    if task_id not in tasks_db:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Task not found"
        )
    
    task = tasks_db[task_id]
    if task.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied: Task belongs to another user"
        )
    
    return APIResponse(
        success=True,
        message="Task retrieved successfully",
        data=task.dict()
    )

@app.put("/tasks/{task_id}", response_model=APIResponse)
async def update_task(
    task_id: str,
    task_data: TaskUpdate,
    current_user: User = Depends(get_current_user)
):
    """
    Update a task.
    
    Args:
        task_id: Task ID to update
        task_data: Updated task data
        current_user: Current authenticated user
        
    Returns:
        APIResponse: Updated task information
        
    Raises:
        HTTPException: If task is not found or doesn't belong to user
    """
    if task_id not in tasks_db:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Task not found"
        )
    
    task = tasks_db[task_id]
    if task.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied: Task belongs to another user"
        )
    
    update_data = task_data.dict(exclude_unset=True)
    
    for field, value in update_data.items():
        setattr(task, field, value)
    
    task.updated_at = datetime.utcnow()
    
    logger.info(f"Updated task: {task.title}")
    
    return APIResponse(
        success=True,
        message="Task updated successfully",
        data=task.dict()
    )

@app.delete("/tasks/{task_id}", response_model=APIResponse)
async def delete_task(
    task_id: str,
    current_user: User = Depends(get_current_user)
):
    """
    Delete a task.
    
    Args:
        task_id: Task ID to delete
        current_user: Current authenticated user
        
    Returns:
        APIResponse: Deletion confirmation
        
    Raises:
        HTTPException: If task is not found or doesn't belong to user
    """
    if task_id not in tasks_db:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Task not found"
        )
    
    task = tasks_db[task_id]
    if task.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied: Task belongs to another user"
        )
    
    task_title = task.title
    del tasks_db[task_id]
    
    logger.info(f"Deleted task: {task_title}")
    
    return APIResponse(
        success=True,
        message="Task deleted successfully",
        data={"deleted_task_id": task_id}
    )

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)