# Teacher AI - NCERT Class 7 Science Learning Platform

An intelligent, adaptive learning platform that helps Class 7 students master NCERT Science through AI-powered teaching, game-based assessments, and personalized learning paths.

## 🎯 Core Philosophy

- **Sequential Learning**: Chapters learned in pedagogically correct order
- **Concept Mastery**: Focus on understanding over syllabus completion
- **Adaptive AI**: System adapts to student, not vice versa
- **Assessment-Driven**: Assessments drive learning planning, not just scoring

## 🏗️ Architecture

### Main Modules

1. **Curriculum & Lesson Planning Engine** - DAG-based learning graph
2. **AI Teaching Engine** - Gemini API-powered adaptive teaching
3. **Game-based Assessment Engine** - Engaging, gamified assessments
4. **Student Knowledge State Tracker** - Real-time progress monitoring
5. **Doubt Solver AI** - Intelligent doubt resolution
6. **Admin Control Panel** - Teacher/admin management (future-ready)

## 🚀 Tech Stack

- **Frontend**: Next.js 14 (React + TypeScript)
- **Backend**: Node.js + Express + TypeScript
- **Database**: PostgreSQL + Redis (for caching)
- **AI**: Google Gemini API
- **Vector DB**: FAISS (for semantic search in doubts)

## 📦 Installation

```bash
# Install all dependencies
npm run install:all

# Set up environment variables
cp env.example .env
# Edit .env with your configuration

# Run development servers
npm run dev
```

## 🔧 Environment Variables

See `env.example` for required environment variables:
- `GEMINI_API_KEY`: Google Gemini API key
- `DATABASE_URL`: PostgreSQL connection string
- `REDIS_URL`: Redis connection string
- `JWT_SECRET`: For authentication

## 📚 Project Structure

```
teacher_ai/
├── frontend/          # Next.js frontend application
├── backend/           # Express backend API
├── shared/            # Shared types and utilities
└── docs/              # Documentation
```

## 🎮 Features

- **Adaptive Learning Path**: DAG-based concept dependencies
- **AI Tutoring**: Personalized explanations with Gemini API
- **Game-based Assessments**: MCQ battles, drag-drop, concept matching
- **Progress Tracking**: Real-time mastery scores and learning analytics
- **Doubt Resolution**: AI-powered doubt solving with context awareness
- **Gamification**: XP points, badges, streaks, mastery medals

## 📖 Learning Flow

1. Student logs in → Dashboard shows current lesson
2. AI teaches concept → Adaptive explanations based on level
3. Game assessment → Mastery score calculated
4. Knowledge state updated → Next lesson unlocked if mastery > 85%
5. Doubts resolved → Linked back to learning plan

## 🔒 Safety & Constraints

- Strictly NCERT-aligned content
- No content beyond Class 7 level
- Age-appropriate language and tone
- No exam pressure language
- Fact-checked content only

