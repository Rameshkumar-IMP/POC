"""
Utility functions and helpers for the API.

This module contains various utility functions, decorators, and helper classes
that can be used throughout the application.
"""

import functools
import time
import hashlib
import secrets
import string
from typing import Any, Callable, Dict, List, Optional, Union
from datetime import datetime, timedelta
import re
import logging

logger = logging.getLogger(__name__)

# Decorators
def timing_decorator(func: Callable) -> Callable:
    """
    Decorator to measure and log function execution time.
    
    Args:
        func: The function to be decorated
        
    Returns:
        Callable: The decorated function
        
    Example:
        @timing_decorator
        def slow_function():
            time.sleep(1)
            return "Done"
    """
    @functools.wraps(func)
    def wrapper(*args, **kwargs):
        start_time = time.time()
        result = func(*args, **kwargs)
        end_time = time.time()
        execution_time = end_time - start_time
        
        logger.info(f"{func.__name__} executed in {execution_time:.4f} seconds")
        return result
    
    return wrapper

def retry_on_exception(max_retries: int = 3, delay: float = 1.0, exceptions: tuple = (Exception,)):
    """
    Decorator to retry a function on specific exceptions.
    
    Args:
        max_retries: Maximum number of retry attempts
        delay: Delay between retries in seconds
        exceptions: Tuple of exception types to catch and retry on
        
    Returns:
        Callable: The decorated function
        
    Example:
        @retry_on_exception(max_retries=3, delay=2.0, exceptions=(ConnectionError,))
        def unreliable_network_call():
            # This will retry up to 3 times on ConnectionError
            pass
    """
    def decorator(func: Callable) -> Callable:
        @functools.wraps(func)
        def wrapper(*args, **kwargs):
            last_exception = None
            
            for attempt in range(max_retries + 1):
                try:
                    return func(*args, **kwargs)
                except exceptions as e:
                    last_exception = e
                    if attempt < max_retries:
                        logger.warning(f"Attempt {attempt + 1} failed for {func.__name__}: {e}. Retrying in {delay}s...")
                        time.sleep(delay)
                    else:
                        logger.error(f"All {max_retries + 1} attempts failed for {func.__name__}")
            
            raise last_exception
        
        return wrapper
    return decorator

def cache_result(ttl_seconds: int = 300):
    """
    Decorator to cache function results for a specified time.
    
    Args:
        ttl_seconds: Time to live for cached results in seconds
        
    Returns:
        Callable: The decorated function
        
    Example:
        @cache_result(ttl_seconds=600)
        def expensive_calculation(data):
            # This result will be cached for 10 minutes
            return complex_calculation(data)
    """
    def decorator(func: Callable) -> Callable:
        cache = {}
        
        @functools.wraps(func)
        def wrapper(*args, **kwargs):
            # Create cache key from function name and arguments
            cache_key = f"{func.__name__}:{hash(str(args) + str(sorted(kwargs.items())))}"
            current_time = time.time()
            
            # Check if cached result exists and is still valid
            if cache_key in cache:
                result, timestamp = cache[cache_key]
                if current_time - timestamp < ttl_seconds:
                    logger.debug(f"Cache hit for {func.__name__}")
                    return result
                else:
                    # Remove expired cache entry
                    del cache[cache_key]
            
            # Execute function and cache result
            result = func(*args, **kwargs)
            cache[cache_key] = (result, current_time)
            logger.debug(f"Cached result for {func.__name__}")
            
            return result
        
        return wrapper
    return decorator

# String utilities
class StringUtils:
    """Utility class for string operations."""
    
    @staticmethod
    def generate_random_string(length: int = 12, include_symbols: bool = False) -> str:
        """
        Generate a random string of specified length.
        
        Args:
            length: Length of the generated string
            include_symbols: Whether to include special symbols
            
        Returns:
            str: Random string
            
        Example:
            >>> StringUtils.generate_random_string(8)
            'aB3xY9mK'
            >>> StringUtils.generate_random_string(10, include_symbols=True)
            'mK#9@xY2!p'
        """
        characters = string.ascii_letters + string.digits
        if include_symbols:
            characters += "!@#$%^&*()_+-=[]{}|;:,.<>?"
        
        return ''.join(secrets.choice(characters) for _ in range(length))
    
    @staticmethod
    def slugify(text: str) -> str:
        """
        Convert text to URL-friendly slug.
        
        Args:
            text: Text to convert to slug
            
        Returns:
            str: URL-friendly slug
            
        Example:
            >>> StringUtils.slugify("Hello World! 123")
            'hello-world-123'
        """
        # Convert to lowercase and replace spaces with hyphens
        slug = re.sub(r'[^\w\s-]', '', text.lower())
        slug = re.sub(r'[-\s]+', '-', slug)
        return slug.strip('-')
    
    @staticmethod
    def truncate_text(text: str, max_length: int, suffix: str = "...") -> str:
        """
        Truncate text to specified length with optional suffix.
        
        Args:
            text: Text to truncate
            max_length: Maximum length of the result
            suffix: Suffix to add if text is truncated
            
        Returns:
            str: Truncated text
            
        Example:
            >>> StringUtils.truncate_text("This is a long text", 10)
            'This is a...'
        """
        if len(text) <= max_length:
            return text
        
        return text[:max_length - len(suffix)] + suffix

# Hash utilities
class HashUtils:
    """Utility class for hashing operations."""
    
    @staticmethod
    def hash_password(password: str, salt: Optional[str] = None) -> tuple[str, str]:
        """
        Hash a password with salt.
        
        Args:
            password: Plain text password
            salt: Optional salt (generated if not provided)
            
        Returns:
            tuple: (hashed_password, salt)
            
        Example:
            >>> hashed, salt = HashUtils.hash_password("mypassword")
            >>> HashUtils.verify_password("mypassword", hashed, salt)
            True
        """
        if salt is None:
            salt = secrets.token_hex(16)
        
        # Combine password and salt
        salted_password = password + salt
        
        # Hash using SHA-256
        hashed = hashlib.sha256(salted_password.encode()).hexdigest()
        
        return hashed, salt
    
    @staticmethod
    def verify_password(password: str, hashed_password: str, salt: str) -> bool:
        """
        Verify a password against its hash.
        
        Args:
            password: Plain text password to verify
            hashed_password: Stored hashed password
            salt: Salt used in hashing
            
        Returns:
            bool: True if password matches, False otherwise
        """
        test_hash, _ = HashUtils.hash_password(password, salt)
        return test_hash == hashed_password
    
    @staticmethod
    def generate_hash(data: str, algorithm: str = "sha256") -> str:
        """
        Generate hash for given data.
        
        Args:
            data: Data to hash
            algorithm: Hash algorithm to use (md5, sha1, sha256, sha512)
            
        Returns:
            str: Hexadecimal hash string
            
        Example:
            >>> HashUtils.generate_hash("hello world")
            'b94d27b9934d3e08a52e52d7da7dabfac484efe37a5380ee9088f7ace2efcde9'
        """
        hash_obj = hashlib.new(algorithm)
        hash_obj.update(data.encode('utf-8'))
        return hash_obj.hexdigest()

# Date and time utilities
class DateTimeUtils:
    """Utility class for date and time operations."""
    
    @staticmethod
    def format_datetime(dt: datetime, format_string: str = "%Y-%m-%d %H:%M:%S") -> str:
        """
        Format datetime object to string.
        
        Args:
            dt: Datetime object to format
            format_string: Format string for datetime
            
        Returns:
            str: Formatted datetime string
            
        Example:
            >>> DateTimeUtils.format_datetime(datetime.now())
            '2023-12-07 14:30:45'
        """
        return dt.strftime(format_string)
    
    @staticmethod
    def parse_datetime(date_string: str, format_string: str = "%Y-%m-%d %H:%M:%S") -> datetime:
        """
        Parse datetime string to datetime object.
        
        Args:
            date_string: Date string to parse
            format_string: Expected format of the date string
            
        Returns:
            datetime: Parsed datetime object
            
        Raises:
            ValueError: If date string cannot be parsed
            
        Example:
            >>> DateTimeUtils.parse_datetime("2023-12-07 14:30:45")
            datetime.datetime(2023, 12, 7, 14, 30, 45)
        """
        return datetime.strptime(date_string, format_string)
    
    @staticmethod
    def time_ago(dt: datetime) -> str:
        """
        Get human-readable time difference from now.
        
        Args:
            dt: Datetime to compare with now
            
        Returns:
            str: Human-readable time difference
            
        Example:
            >>> DateTimeUtils.time_ago(datetime.now() - timedelta(hours=2))
            '2 hours ago'
        """
        now = datetime.utcnow()
        diff = now - dt
        
        if diff.days > 0:
            return f"{diff.days} day{'s' if diff.days != 1 else ''} ago"
        elif diff.seconds > 3600:
            hours = diff.seconds // 3600
            return f"{hours} hour{'s' if hours != 1 else ''} ago"
        elif diff.seconds > 60:
            minutes = diff.seconds // 60
            return f"{minutes} minute{'s' if minutes != 1 else ''} ago"
        else:
            return "just now"
    
    @staticmethod
    def is_weekend(dt: datetime) -> bool:
        """
        Check if given datetime is a weekend.
        
        Args:
            dt: Datetime to check
            
        Returns:
            bool: True if weekend, False otherwise
            
        Example:
            >>> DateTimeUtils.is_weekend(datetime(2023, 12, 9))  # Saturday
            True
        """
        return dt.weekday() >= 5  # Saturday = 5, Sunday = 6

# Validation utilities
class ValidationUtils:
    """Utility class for data validation."""
    
    @staticmethod
    def is_valid_email(email: str) -> bool:
        """
        Validate email address format.
        
        Args:
            email: Email address to validate
            
        Returns:
            bool: True if valid email format, False otherwise
            
        Example:
            >>> ValidationUtils.is_valid_email("user@example.com")
            True
            >>> ValidationUtils.is_valid_email("invalid-email")
            False
        """
        pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
        return re.match(pattern, email) is not None
    
    @staticmethod
    def is_valid_phone(phone: str) -> bool:
        """
        Validate phone number format.
        
        Args:
            phone: Phone number to validate
            
        Returns:
            bool: True if valid phone format, False otherwise
            
        Example:
            >>> ValidationUtils.is_valid_phone("+1-555-123-4567")
            True
            >>> ValidationUtils.is_valid_phone("123")
            False
        """
        # Remove all non-digit characters except +
        cleaned = re.sub(r'[^\d+]', '', phone)
        
        # Check if it starts with + and has 10-15 digits
        if cleaned.startswith('+'):
            digits = cleaned[1:]
            return len(digits) >= 10 and len(digits) <= 15 and digits.isdigit()
        
        # Check if it has 10-15 digits without country code
        return len(cleaned) >= 10 and len(cleaned) <= 15 and cleaned.isdigit()
    
    @staticmethod
    def is_valid_url(url: str) -> bool:
        """
        Validate URL format.
        
        Args:
            url: URL to validate
            
        Returns:
            bool: True if valid URL format, False otherwise
            
        Example:
            >>> ValidationUtils.is_valid_url("https://example.com")
            True
            >>> ValidationUtils.is_valid_url("not-a-url")
            False
        """
        pattern = r'^https?://(?:[-\w.])+(?:\:[0-9]+)?(?:/(?:[\w/_.])*(?:\?(?:[\w&=%.])*)?(?:\#(?:[\w.])*)?)?$'
        return re.match(pattern, url) is not None

# Data processing utilities
class DataUtils:
    """Utility class for data processing operations."""
    
    @staticmethod
    def flatten_dict(d: Dict[str, Any], parent_key: str = '', sep: str = '.') -> Dict[str, Any]:
        """
        Flatten a nested dictionary.
        
        Args:
            d: Dictionary to flatten
            parent_key: Parent key for nested items
            sep: Separator for nested keys
            
        Returns:
            Dict: Flattened dictionary
            
        Example:
            >>> DataUtils.flatten_dict({'a': {'b': 1, 'c': 2}})
            {'a.b': 1, 'a.c': 2}
        """
        items = []
        for k, v in d.items():
            new_key = f"{parent_key}{sep}{k}" if parent_key else k
            if isinstance(v, dict):
                items.extend(DataUtils.flatten_dict(v, new_key, sep=sep).items())
            else:
                items.append((new_key, v))
        return dict(items)
    
    @staticmethod
    def group_by(items: List[Dict[str, Any]], key: str) -> Dict[str, List[Dict[str, Any]]]:
        """
        Group list of dictionaries by a specific key.
        
        Args:
            items: List of dictionaries to group
            key: Key to group by
            
        Returns:
            Dict: Grouped items
            
        Example:
            >>> items = [{'name': 'Alice', 'age': 25}, {'name': 'Bob', 'age': 25}]
            >>> DataUtils.group_by(items, 'age')
            {25: [{'name': 'Alice', 'age': 25}, {'name': 'Bob', 'age': 25}]}
        """
        grouped = {}
        for item in items:
            group_key = item.get(key)
            if group_key not in grouped:
                grouped[group_key] = []
            grouped[group_key].append(item)
        return grouped
    
    @staticmethod
    def remove_duplicates(items: List[Any], key: Optional[Callable] = None) -> List[Any]:
        """
        Remove duplicates from a list.
        
        Args:
            items: List to remove duplicates from
            key: Optional function to extract comparison key
            
        Returns:
            List: List with duplicates removed
            
        Example:
            >>> DataUtils.remove_duplicates([1, 2, 2, 3, 3, 3])
            [1, 2, 3]
            >>> DataUtils.remove_duplicates([{'id': 1}, {'id': 2}, {'id': 1}], key=lambda x: x['id'])
            [{'id': 1}, {'id': 2}]
        """
        if key is None:
            return list(dict.fromkeys(items))  # Preserves order
        
        seen = set()
        result = []
        for item in items:
            item_key = key(item)
            if item_key not in seen:
                seen.add(item_key)
                result.append(item)
        return result

# Configuration utilities
class ConfigUtils:
    """Utility class for configuration management."""
    
    @staticmethod
    def get_env_var(key: str, default: Optional[str] = None, required: bool = False) -> Optional[str]:
        """
        Get environment variable with optional default and validation.
        
        Args:
            key: Environment variable key
            default: Default value if not found
            required: Whether the variable is required
            
        Returns:
            str: Environment variable value or default
            
        Raises:
            ValueError: If required variable is not found
            
        Example:
            >>> ConfigUtils.get_env_var('DATABASE_URL', default='sqlite:///app.db')
            'sqlite:///app.db'
        """
        import os
        value = os.getenv(key, default)
        
        if required and value is None:
            raise ValueError(f"Required environment variable '{key}' is not set")
        
        return value
    
    @staticmethod
    def get_bool_env_var(key: str, default: bool = False) -> bool:
        """
        Get boolean environment variable.
        
        Args:
            key: Environment variable key
            default: Default boolean value
            
        Returns:
            bool: Boolean value from environment variable
            
        Example:
            >>> ConfigUtils.get_bool_env_var('DEBUG', default=False)
            False
        """
        import os
        value = os.getenv(key, str(default)).lower()
        return value in ('true', '1', 'yes', 'on')

# Error handling utilities
class ErrorUtils:
    """Utility class for error handling."""
    
    @staticmethod
    def safe_execute(func: Callable, *args, **kwargs) -> tuple[bool, Any, Optional[Exception]]:
        """
        Safely execute a function and return result with error information.
        
        Args:
            func: Function to execute
            *args: Function arguments
            **kwargs: Function keyword arguments
            
        Returns:
            tuple: (success, result, error)
            
        Example:
            >>> success, result, error = ErrorUtils.safe_execute(int, "123")
            >>> success, result
            (True, 123)
            >>> success, result, error = ErrorUtils.safe_execute(int, "abc")
            >>> success
            False
        """
        try:
            result = func(*args, **kwargs)
            return True, result, None
        except Exception as e:
            logger.error(f"Error in {func.__name__}: {e}")
            return False, None, e
    
    @staticmethod
    def format_exception(e: Exception) -> str:
        """
        Format exception for logging or display.
        
        Args:
            e: Exception to format
            
        Returns:
            str: Formatted exception string
            
        Example:
            >>> ErrorUtils.format_exception(ValueError("Invalid input"))
            'ValueError: Invalid input'
        """
        return f"{type(e).__name__}: {str(e)}"