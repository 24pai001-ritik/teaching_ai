# Quick Start Guide

Get Teacher AI up and running in 5 minutes!

## Prerequisites Check

- ✅ Node.js 18+ installed
- ✅ PostgreSQL installed and running
- ✅ Google Gemini API key (get from https://makersuite.google.com/app/apikey)

## Step-by-Step Setup

### 1. Install Dependencies

```bash
# Install all dependencies (root, frontend, backend)
npm run install:all
```

### 2. Set Up Database

```bash
# Create database
createdb teacher_ai

# Or using psql:
psql -c "CREATE DATABASE teacher_ai;"
```

### 3. Configure Environment

```bash
# Copy example env file
cp .env.example .env

# Edit .env and add:
# - Your PostgreSQL connection string
# - Your Gemini API key
# - A JWT secret
```

### 4. Initialize Database Schema

```bash
# Run the schema
psql -d teacher_ai -f backend/src/database/schema.sql
```

### 5. Seed Sample Data (Optional)

```bash
cd backend
npm run seed
```

### 6. Start the Application

```bash
# From root directory - starts both frontend and backend
npm run dev
```

### 7. Access the App

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:3001
- **Health Check**: http://localhost:3001/health

## First Steps

1. **Register**: Go to http://localhost:3000/login and create an account
2. **Start Learning**: Click "Continue Learning" on the dashboard
3. **Play Games**: Test your knowledge with game-based assessments
4. **Ask Doubts**: Use the doubt solver for any questions

## Troubleshooting

### Database Connection Error
```bash
# Check PostgreSQL is running
pg_isready

# Test connection
psql -d teacher_ai -c "SELECT 1;"
```

### Port Already in Use
- Change `PORT` in `.env` for backend
- Change port in `frontend/next.config.js` for frontend

### Gemini API Error
- Verify your API key is correct
- Check your API quota at https://makersuite.google.com/app/apikey

## Next Steps

- Add more NCERT chapters and concepts
- Customize AI prompts
- Add more game questions
- Deploy to production

For detailed documentation, see:
- [System Design](./docs/SYSTEM_DESIGN.md)
- [Setup Guide](./docs/SETUP_GUIDE.md)
- [AI Prompt Templates](./docs/AI_PROMPT_TEMPLATES.md)

