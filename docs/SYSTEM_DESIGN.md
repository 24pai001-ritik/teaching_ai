# Teacher AI - System Design Document

## Overview

Teacher AI is an intelligent, adaptive learning platform designed for Class 7 students to master NCERT Science through AI-powered teaching, game-based assessments, and personalized learning paths.

## Core Philosophy

1. **Sequential Learning**: Chapters must be learned in pedagogically correct order
2. **Concept Mastery**: Focus on understanding over syllabus completion
3. **Adaptive AI**: System adapts to student, not vice versa
4. **Assessment-Driven**: Assessments drive learning planning, not just scoring

## Architecture

### System Components

```
┌─────────────────────────────────────────────────────────────┐
│                        Frontend (Next.js)                     │
│  - Student Dashboard                                         │
│  - Learning Interface                                         │
│  - Game-based Assessment UI                                   │
│  - Doubt Solver Interface                                     │
└──────────────────────┬────────────────────────────────────────┘
                       │
                       │ HTTP/REST API
                       │
┌──────────────────────▼────────────────────────────────────────┐
│                    Backend (Node.js/Express)                   │
│  ┌──────────────────────────────────────────────────────────┐ │
│  │  Curriculum Engine (DAG-based Learning Graph)            │ │
│  └──────────────────────────────────────────────────────────┘ │
│  ┌──────────────────────────────────────────────────────────┐ │
│  │  AI Teaching Engine (Gemini API)                         │ │
│  └──────────────────────────────────────────────────────────┘ │
│  ┌──────────────────────────────────────────────────────────┐ │
│  │  Assessment Engine (Game-based)                          │ │
│  └──────────────────────────────────────────────────────────┘ │
│  ┌──────────────────────────────────────────────────────────┐ │
│  │  Knowledge Tracker (Progress & Analytics)                │ │
│  └──────────────────────────────────────────────────────────┘ │
│  ┌──────────────────────────────────────────────────────────┐ │
│  │  Doubt Solver (Context-aware AI)                         │ │
│  └──────────────────────────────────────────────────────────┘ │
│  ┌──────────────────────────────────────────────────────────┐ │
│  │  Learning Plan Updater (Adaptive Planning)               │ │
│  └──────────────────────────────────────────────────────────┘ │
└──────────────────────┬────────────────────────────────────────┘
                       │
        ┌──────────────┼──────────────┐
        │              │              │
┌───────▼──────┐ ┌────▼─────┐ ┌─────▼──────┐
│  PostgreSQL  │ │  Redis   │ │ Gemini API │
│  (Primary DB)│ │  (Cache)  │ │   (AI)     │
└──────────────┘ └───────────┘ └────────────┘
```

## Module Details

### 1. Curriculum & Lesson Planning Engine

**Purpose**: Manages learning graph (DAG) and determines learning order

**Key Features**:
- Directed Acyclic Graph (DAG) for concept dependencies
- Topological sorting for learning order
- Prerequisite checking
- Concept unlocking logic

**Algorithms**:
- Topological Sort (Kahn's algorithm)
- Mastery-based progression

**Data Structures**:
```typescript
LearningGraph {
  chapters: Chapter[]
  conceptMap: Record<string, Concept>
  dependencyGraph: Record<string, string[]>
}
```

### 2. AI Teaching Engine

**Purpose**: Provides adaptive, pedagogically sound teaching

**Key Features**:
- Gemini API integration
- Adaptive explanations based on student level
- Multiple teaching modes (explain, ask, correct, reinforce, revise)
- Misconception detection and addressing

**Teaching Modes**:
- `explain`: Initial concept explanation
- `ask`: Diagnostic questioning
- `correct`: Error correction
- `reinforce`: Positive reinforcement
- `revise`: Spaced repetition

**Prompt Engineering**:
- Age-appropriate language (Class 7 level)
- Simple English + optional Hinglish
- Step-by-step explanations
- Daily life analogies
- NCERT-aligned content only

### 3. Game-based Assessment Engine

**Purpose**: Engaging assessments that feel like games

**Game Types**:
- MCQ battles
- Drag & drop labeling
- Concept matching
- Scenario simulation
- Timed challenges

**Scoring Algorithm** (Simplified IRT):
```
Mastery Score = (Correctness × Difficulty Weight) + Time Bonus
- Correctness: (correctAnswers / totalQuestions) × 100
- Difficulty Weight: 1 + (averageDifficulty - 3) × 0.1
- Time Bonus: Based on efficiency (max ±10 points)
```

**Error Analysis**:
- Misconception detection
- Error pattern identification
- Adaptive difficulty adjustment

### 4. Student Knowledge State Tracker

**Purpose**: Real-time progress monitoring and analytics

**Tracked Metrics**:
- Concept mastery scores (0-100)
- Confidence scores
- Attempt history
- Time spent per concept
- Error patterns
- Misconceptions
- XP points and level
- Learning streak
- Badges earned

**Algorithms**:
- Mastery-based progression
- Forgetting curve (revision triggers)
- XP and leveling system

### 5. Doubt Solver AI

**Purpose**: Intelligent doubt resolution with context awareness

**Features**:
- Doubt categorization (conceptual, numerical, definition, why, exam-oriented)
- Prerequisite checking
- Concept accessibility validation
- Related concept linking
- Context-aware responses

**Response Rules**:
- Never jump to advanced answers
- Link back to learning plan
- Guide to prerequisites if needed
- Use diagrams/visual descriptions
- Ask clarifying questions if vague

### 6. Learning Plan Update Logic

**Purpose**: Automatically adapt learning plan based on performance

**Update Triggers**:
1. **After Game Result**:
   - Mastery < 60% → Add revision, reduce difficulty
   - Mastery ≥ 85% → Unlock next concept

2. **After Wrong Answers**:
   - 3+ wrong answers → Review prerequisites, add revision

3. **After Inactivity**:
   - 7+ days → Suggest revision of old concepts

4. **After Doubt Patterns**:
   - 3+ doubts on same concept → Add detailed revision

## Data Models

### Core Entities

**Student**
- id, email, name, password_hash, grade

**Chapter**
- id, number, title, description, order_index

**Topic**
- id, chapter_id, title, order_index

**Concept**
- id, topic_id, chapter_id, title, definition
- examples, visual_explanation, common_misconceptions
- difficulty, estimated_time, learning_objectives

**Concept Prerequisites** (DAG edges)
- concept_id, prerequisite_id

**Concept Mastery**
- student_id, concept_id, mastery_score, confidence_score
- attempts, last_revised, error_patterns, misconceptions

**Game Questions**
- id, concept_id, type, question, options
- correct_answer, explanation, difficulty, time_limit

**Game Sessions**
- id, student_id, concept_id, score, time_spent
- correct_answers, total_questions, error_analysis

**AI Teaching Sessions**
- id, student_id, concept_id, mode, student_level
- messages, checkpoints

**Doubts**
- id, student_id, question, concept_id, category
- resolved, ai_response, linked_concepts

**Learning Plan Updates**
- id, student_id, reason, changes, timestamp

## API Endpoints

### Authentication
- `POST /api/students/register` - Register new student
- `POST /api/students/login` - Login student

### Learning
- `GET /api/students/learning-state` - Get complete learning state
- `GET /api/students/current-lesson` - Get current lesson with AI explanation
- `GET /api/students/analytics` - Get learning analytics

### Assessment
- `GET /api/students/game-questions/:conceptId` - Get game questions
- `POST /api/students/game-result` - Submit game result

### Doubt Solving
- `POST /api/students/doubt` - Ask a doubt

## Learning Flow

```
1. Student logs in
   ↓
2. Dashboard shows current lesson
   ↓
3. AI teaches concept (adaptive explanation)
   ↓
4. Student answers diagnostic question
   ↓
5. AI provides feedback
   ↓
6. Student plays game to test knowledge
   ↓
7. Game result analyzed → Mastery score calculated
   ↓
8. Knowledge state updated
   ↓
9. Learning plan updated:
   - If mastery < 60% → Add revision
   - If mastery ≥ 85% → Unlock next concept
   ↓
10. Next lesson unlocked (if prerequisites met)
```

## Safety & Constraints

1. **Content Safety**:
   - Strictly NCERT-aligned
   - No content beyond Class 7 level
   - Fact-checked content only
   - No hallucinated information

2. **Age Appropriateness**:
   - Simple English + optional Hinglish
   - Grade-appropriate vocabulary
   - Encouraging tone, no pressure
   - No exam pressure language

3. **Pedagogical Safety**:
   - Sequential learning enforced
   - Prerequisites must be met
   - No skipping concepts
   - Mastery-based progression

## Gamification System

- **XP Points**: Awarded for completing lessons and games
- **Levels**: Based on total XP (100 XP per level initially, exponential after level 10)
- **Streaks**: Daily learning streaks
- **Badges**: Achievement badges for milestones
- **Mastery Medals**: For concepts mastered (≥85%)

## Future Enhancements

1. **Vector Search**: Use FAISS/Pinecone for semantic doubt matching
2. **Admin Panel**: Teacher/admin control panel
3. **Analytics Dashboard**: Detailed learning analytics
4. **Multi-modal Learning**: Images, videos, interactive diagrams
5. **Parent Dashboard**: Progress visibility for parents
6. **Offline Mode**: Download lessons for offline learning
7. **Voice Interaction**: Voice-based doubt asking
8. **Collaborative Learning**: Study groups and peer learning

## Performance Considerations

- **Caching**: Redis for frequently accessed data
- **Database Indexing**: Indexes on student_id, concept_id, etc.
- **Rate Limiting**: API rate limiting to prevent abuse
- **Connection Pooling**: PostgreSQL connection pooling
- **CDN**: Static assets served via CDN

## Security

- **Authentication**: JWT-based authentication
- **Password Hashing**: bcrypt with salt rounds
- **Input Validation**: Zod schema validation
- **SQL Injection Prevention**: Parameterized queries
- **CORS**: Configured CORS policies
- **Helmet**: Security headers via Helmet.js

