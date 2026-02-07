# Setup Guide

## Prerequisites

- Node.js 18+ and npm
- PostgreSQL 14+
- Redis (optional, for caching)
- Google Gemini API key

## Installation Steps

### 1. Clone and Install Dependencies

```bash
# Install root dependencies
npm install

# Install frontend dependencies
cd frontend
npm install

# Install backend dependencies
cd ../backend
npm install
```

### 2. Database Setup

```bash
# Create PostgreSQL database
createdb teacher_ai

# Run schema
psql -d teacher_ai -f backend/src/database/schema.sql

# (Optional) Seed sample data
cd backend
npm run seed
```

### 3. Environment Variables

Create `.env` file in the root directory:

```env
# Database
DATABASE_URL=postgresql://user:password@localhost:5432/teacher_ai

# Redis (optional)
REDIS_URL=redis://localhost:6379

# JWT Secret
JWT_SECRET=your-secret-key-here

# Gemini API
GEMINI_API_KEY=your-gemini-api-key

# API URL (for frontend)
NEXT_PUBLIC_API_URL=http://localhost:3001

# Ports
PORT=3001
```

### 4. Get Gemini API Key

1. Visit https://makersuite.google.com/app/apikey
2. Create a new API key
3. Add it to `.env` file

### 5. Run the Application

```bash
# From root directory - runs both frontend and backend
npm run dev

# Or run separately:
# Terminal 1 - Backend
cd backend
npm run dev

# Terminal 2 - Frontend
cd frontend
npm run dev
```

### 6. Access the Application

- Frontend: http://localhost:3000
- Backend API: http://localhost:3001
- Health Check: http://localhost:3001/health

## Initial Setup

1. **Register a Student Account**:
   - Go to http://localhost:3000/login
   - Click "Register"
   - Create an account

2. **Seed Curriculum Data** (if not done):
   ```bash
   cd backend
   npm run seed
   ```

3. **Start Learning**:
   - Login to dashboard
   - Click "Continue Learning"
   - AI will start teaching the first concept

## Development

### Backend Development

```bash
cd backend
npm run dev  # Uses tsx for hot reload
npm run build  # Build for production
npm run type-check  # Type checking
```

### Frontend Development

```bash
cd frontend
npm run dev  # Next.js dev server
npm run build  # Production build
npm run lint  # ESLint
```

## Production Deployment

### Backend

1. Build the backend:
   ```bash
   cd backend
   npm run build
   ```

2. Run with PM2 or similar:
   ```bash
   pm2 start dist/index.js
   ```

### Frontend

1. Build the frontend:
   ```bash
   cd frontend
   npm run build
   ```

2. Start production server:
   ```bash
   npm start
   ```

Or deploy to Vercel/Netlify:
```bash
cd frontend
vercel deploy
```

## Troubleshooting

### Database Connection Issues

- Check PostgreSQL is running: `pg_isready`
- Verify DATABASE_URL in `.env`
- Check database exists: `psql -l | grep teacher_ai`

### Gemini API Issues

- Verify API key is correct
- Check API quota/limits
- Ensure internet connection

### Port Conflicts

- Change PORT in `.env` for backend
- Change port in `frontend/next.config.js` for frontend

## Next Steps

1. Add more NCERT Class 7 Science chapters and concepts
2. Create more game questions
3. Customize AI prompts for your needs
4. Add more gamification features
5. Set up monitoring and analytics

