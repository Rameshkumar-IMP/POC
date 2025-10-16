// Login Form Validation and Handling
class LoginValidator {
    constructor() {
        this.form = document.getElementById('loginForm');
        this.emailInput = document.getElementById('email');
        this.passwordInput = document.getElementById('password');
        this.togglePasswordBtn = document.getElementById('togglePassword');
        this.loginBtn = document.getElementById('loginBtn');
        this.rememberMe = document.getElementById('rememberMe');
        
        this.emailError = document.getElementById('emailError');
        this.passwordError = document.getElementById('passwordError');
        this.generalError = document.getElementById('generalError');
        
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.setupPasswordToggle();
    }

    setupEventListeners() {
        // Real-time validation
        this.emailInput.addEventListener('blur', () => this.validateEmail());
        this.passwordInput.addEventListener('blur', () => this.validatePassword());
        
        // Form submission
        this.form.addEventListener('submit', (e) => this.handleSubmit(e));
        
        // Clear errors on input
        this.emailInput.addEventListener('input', () => this.clearFieldError('email'));
        this.passwordInput.addEventListener('input', () => this.clearFieldError('password'));
    }

    setupPasswordToggle() {
        this.togglePasswordBtn.addEventListener('click', () => {
            const type = this.passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
            this.passwordInput.setAttribute('type', type);
            
            const icon = this.togglePasswordBtn.querySelector('i');
            icon.classList.toggle('fa-eye');
            icon.classList.toggle('fa-eye-slash');
        });
    }

    // Email validation
    validateEmail() {
        const email = this.emailInput.value.trim();
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        
        if (!email) {
            this.showFieldError('email', 'Email is required');
            return false;
        }
        
        if (!emailRegex.test(email)) {
            this.showFieldError('email', 'Please enter a valid email address');
            return false;
        }
        
        this.showFieldSuccess('email');
        return true;
    }

    // Password validation
    validatePassword() {
        const password = this.passwordInput.value;
        
        if (!password) {
            this.showFieldError('password', 'Password is required');
            return false;
        }
        
        if (password.length < 6) {
            this.showFieldError('password', 'Password must be at least 6 characters long');
            return false;
        }
        
        // Additional password strength validation
        const hasUpperCase = /[A-Z]/.test(password);
        const hasLowerCase = /[a-z]/.test(password);
        const hasNumbers = /\d/.test(password);
        const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);
        
        if (password.length >= 6 && password.length < 8) {
            if (!hasUpperCase || !hasLowerCase || !hasNumbers) {
                this.showFieldError('password', 'Password should contain uppercase, lowercase, and numbers');
                return false;
            }
        }
        
        this.showFieldSuccess('password');
        return true;
    }

    // Show field error
    showFieldError(field, message) {
        const input = this[`${field}Input`];
        const errorElement = this[`${field}Error`];
        
        input.classList.remove('success');
        input.classList.add('error');
        errorElement.textContent = message;
        errorElement.style.display = 'flex';
    }

    // Show field success
    showFieldSuccess(field) {
        const input = this[`${field}Input`];
        const errorElement = this[`${field}Error`];
        
        input.classList.remove('error');
        input.classList.add('success');
        errorElement.textContent = '';
        errorElement.style.display = 'none';
    }

    // Clear field error
    clearFieldError(field) {
        const input = this[`${field}Input`];
        const errorElement = this[`${field}Error`];
        
        input.classList.remove('error', 'success');
        errorElement.textContent = '';
        errorElement.style.display = 'none';
    }

    // Clear all errors
    clearAllErrors() {
        this.clearFieldError('email');
        this.clearFieldError('password');
        this.generalError.textContent = '';
        this.generalError.style.display = 'none';
    }

    // Show general error
    showGeneralError(message) {
        this.generalError.textContent = message;
        this.generalError.style.display = 'block';
    }

    // Set loading state
    setLoadingState(loading) {
        const btnText = this.loginBtn.querySelector('.btn-text');
        const btnLoader = this.loginBtn.querySelector('.btn-loader');
        
        if (loading) {
            this.loginBtn.disabled = true;
            btnText.style.display = 'none';
            btnLoader.style.display = 'flex';
        } else {
            this.loginBtn.disabled = false;
            btnText.style.display = 'block';
            btnLoader.style.display = 'none';
        }
    }

    // Handle form submission
    async handleSubmit(e) {
        e.preventDefault();
        
        this.clearAllErrors();
        
        // Validate all fields
        const isEmailValid = this.validateEmail();
        const isPasswordValid = this.validatePassword();
        
        if (!isEmailValid || !isPasswordValid) {
            return;
        }
        
        // Set loading state
        this.setLoadingState(true);
        
        try {
            // Simulate API call
            const loginData = {
                email: this.emailInput.value.trim(),
                password: this.passwordInput.value,
                rememberMe: this.rememberMe.checked
            };
            
            const response = await this.performLogin(loginData);
            
            if (response.success) {
                this.showSuccessModal();
                // In a real app, you would redirect or update the UI
                console.log('Login successful:', response.user);
            } else {
                this.showGeneralError(response.message || 'Login failed. Please try again.');
            }
        } catch (error) {
            console.error('Login error:', error);
            this.showGeneralError('An error occurred. Please try again later.');
        } finally {
            this.setLoadingState(false);
        }
    }

    // Simulate login API call
    async performLogin(loginData) {
        // Simulate network delay
        await new Promise(resolve => setTimeout(resolve, 1500));
        
        // Mock validation - in a real app, this would be a server call
        const validCredentials = {
            'user@example.com': 'password123',
            'admin@example.com': 'admin123',
            'test@test.com': 'test123'
        };
        
        const { email, password } = loginData;
        
        if (validCredentials[email] && validCredentials[email] === password) {
            return {
                success: true,
                user: {
                    id: 1,
                    email: email,
                    name: email.split('@')[0],
                    role: email.includes('admin') ? 'admin' : 'user'
                },
                token: 'mock-jwt-token-' + Date.now()
            };
        } else {
            return {
                success: false,
                message: 'Invalid email or password'
            };
        }
    }

    // Show success modal
    showSuccessModal() {
        const modal = document.getElementById('successModal');
        modal.style.display = 'block';
        
        // Auto-close after 3 seconds
        setTimeout(() => {
            this.closeModal();
        }, 3000);
    }

    // Close modal
    closeModal() {
        const modal = document.getElementById('successModal');
        modal.style.display = 'none';
    }
}

// Utility functions
function closeModal() {
    const modal = document.getElementById('successModal');
    modal.style.display = 'none';
}

// Initialize the login validator when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new LoginValidator();
});

// Additional utility functions for enhanced UX
document.addEventListener('DOMContentLoaded', () => {
    // Add enter key support for form submission
    document.addEventListener('keypress', (e) => {
        if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') {
            const form = document.getElementById('loginForm');
            if (form) {
                form.dispatchEvent(new Event('submit'));
            }
        }
    });
    
    // Add focus management
    const inputs = document.querySelectorAll('input[type="email"], input[type="password"]');
    inputs.forEach((input, index) => {
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                const nextInput = inputs[index + 1];
                if (nextInput) {
                    nextInput.focus();
                } else {
                    // Submit form if it's the last input
                    document.getElementById('loginForm').dispatchEvent(new Event('submit'));
                }
            }
        });
    });
});

// Demo credentials display (for testing purposes)
document.addEventListener('DOMContentLoaded', () => {
    // Add demo credentials info (remove in production)
    const demoInfo = document.createElement('div');
    demoInfo.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: rgba(0,0,0,0.8);
        color: white;
        padding: 15px;
        border-radius: 10px;
        font-size: 12px;
        max-width: 250px;
        z-index: 1000;
    `;
    demoInfo.innerHTML = `
        <strong>Demo Credentials:</strong><br>
        • user@example.com / password123<br>
        • admin@example.com / admin123<br>
        • test@test.com / test123
    `;
    document.body.appendChild(demoInfo);
    
    // Hide demo info after 10 seconds
    setTimeout(() => {
        demoInfo.style.opacity = '0';
        demoInfo.style.transition = 'opacity 0.5s';
        setTimeout(() => demoInfo.remove(), 500);
    }, 10000);
});