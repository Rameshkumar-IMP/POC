# Login User Story with Validation

A comprehensive login system with robust client-side and server-side validation, modern UI, and security best practices.

## 🚀 Features

- **Modern UI/UX** - Clean, responsive design with smooth animations
- **Real-time Validation** - Instant feedback on form inputs
- **Security First** - Rate limiting, password hashing, JWT authentication
- **Accessibility** - Keyboard navigation, screen reader support
- **Mobile Responsive** - Works perfectly on all device sizes

## 🛠️ Tech Stack

### Frontend
- HTML5 with semantic structure
- CSS3 with modern styling and animations
- Vanilla JavaScript (ES6+) with class-based architecture

### Backend
- Node.js with Express.js
- bcrypt for password hashing
- JWT for authentication
- express-validator for input validation
- Helmet.js for security headers
- Rate limiting for brute force protection

## 📋 User Story

**As a** user  
**I want to** log into the application securely  
**So that** I can access my personalized dashboard and protected features

## ✅ Validation Features

### Client-Side Validation
- Email format validation with regex
- Password strength requirements
- Real-time validation feedback
- Visual indicators for valid/invalid fields
- Form submission prevention with invalid data

### Server-Side Validation
- Comprehensive input validation using express-validator
- Password strength enforcement
- Rate limiting (5 attempts per 15 minutes)
- Secure password hashing with bcrypt
- JWT token generation and validation

## 🔐 Security Features

- **Rate Limiting** - Prevents brute force attacks
- **Password Hashing** - bcrypt with salt rounds
- **JWT Authentication** - Secure token-based auth
- **Input Sanitization** - XSS and injection protection
- **Security Headers** - Helmet.js configuration
- **CORS Protection** - Cross-origin request security

## 🎯 Demo Credentials

For testing purposes, use these credentials:

| Email | Password | Role |
|-------|----------|------|
| user@example.com | password123 | user |
| admin@example.com | admin123 | admin |
| test@test.com | test123 | user |

## 🚀 Quick Start

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Start the Server**
   ```bash
   npm start
   # or for development with auto-reload
   npm run dev
   ```

3. **Open in Browser**
   ```
   http://localhost:3000
   ```

## 📁 Project Structure

```
├── index.html          # Main HTML file
├── styles.css          # CSS styling
├── script.js           # Client-side JavaScript
├── server.js           # Express.js server
├── package.json        # Dependencies and scripts
├── USER_STORY.md       # Detailed user story documentation
└── README.md           # This file
```

## 🔧 API Endpoints

### POST /api/login
Login with email and password

**Request:**
```json
{
    "email": "user@example.com",
    "password": "password123",
    "rememberMe": false
}
```

**Response:**
```json
{
    "success": true,
    "message": "Login successful",
    "user": {
        "id": 1,
        "email": "user@example.com",
        "name": "John Doe",
        "role": "user"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "expiresIn": "24h"
}
```

### GET /api/profile
Get user profile (requires authentication)

**Headers:**
```
Authorization: Bearer <token>
```

## 🎨 UI Features

- **Modern Design** - Gradient backgrounds, smooth animations
- **Responsive Layout** - Mobile-first approach
- **Interactive Elements** - Hover effects, loading states
- **Form Validation** - Real-time feedback with visual indicators
- **Success Modal** - Confirmation dialog after successful login
- **Password Toggle** - Show/hide password functionality

## 🔍 Validation Rules

### Email Validation
- Required field
- Valid email format (regex: `/^[^\s@]+@[^\s@]+\.[^\s@]+$/`)
- Server-side normalization

### Password Validation
- Required field
- Minimum 6 characters
- Enhanced validation for 8+ characters:
  - At least one uppercase letter
  - At least one lowercase letter
  - At least one number

## 🛡️ Security Best Practices

1. **Input Validation** - Both client and server-side
2. **Password Security** - Hashing with bcrypt
3. **Rate Limiting** - Prevent brute force attacks
4. **Token Security** - JWT with expiration
5. **Security Headers** - Helmet.js protection
6. **Error Handling** - Secure error messages

## 📱 Browser Support

- Chrome 60+
- Firefox 55+
- Safari 12+
- Edge 79+

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

MIT License - see LICENSE file for details

## 🆘 Support

For questions or issues, please open an issue in the repository.

---

**Note:** This is a demonstration project. In production, ensure you:
- Use environment variables for secrets
- Implement proper database storage
- Add comprehensive logging
- Set up monitoring and alerting
- Follow your organization's security policies