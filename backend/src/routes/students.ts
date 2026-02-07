import express from 'express';
import { Database } from '../database/db';
import { KnowledgeTracker } from '../engines/knowledge-tracker';
import { CurriculumEngine } from '../engines/curriculum-engine';
import { AITeachingEngine } from '../engines/ai-teaching-engine';
import { AssessmentEngine } from '../engines/assessment-engine';
import { DoubtSolver } from '../engines/doubt-solver';
import { LearningPlanUpdater } from '../engines/learning-plan-updater';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const router = express.Router();
const db = Database.getInstance();
const knowledgeTracker = new KnowledgeTracker();
const curriculumEngine = new CurriculumEngine();
const aiTeachingEngine = new AITeachingEngine();
const assessmentEngine = new AssessmentEngine();
const doubtSolver = new DoubtSolver();
const learningPlanUpdater = new LearningPlanUpdater();

// Middleware to verify JWT
const authenticate = (req: express.Request, res: express.Response, next: express.NextFunction) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) {
    return res.status(401).json({ error: 'No token provided' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret') as { studentId: string };
    (req as any).studentId = decoded.studentId;
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid token' });
  }
};

// Register student
router.post('/register', async (req, res) => {
  try {
    const { email, name, password } = req.body;

    if (!email || !name || !password) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Check if student exists
    const existing = await db.query('SELECT id FROM students WHERE email = $1', [email]);
    if (existing.rows.length > 0) {
      return res.status(400).json({ error: 'Student already exists' });
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);

    // Create student
    const result = await db.query(
      'INSERT INTO students (email, name, password_hash) VALUES ($1, $2, $3) RETURNING id, email, name',
      [email, name, passwordHash]
    );

    const student = result.rows[0];

    // Initialize learning state
    await db.query(
      'INSERT INTO student_learning_states (student_id, xp, level, streak) VALUES ($1, 0, 1, 0)',
      [student.id]
    );

    // Generate token
    const token = jwt.sign({ studentId: student.id }, process.env.JWT_SECRET || 'secret', {
      expiresIn: '7d',
    });

    res.json({ student, token });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Registration failed' });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    const result = await db.query('SELECT * FROM students WHERE email = $1', [email]);
    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const student = result.rows[0];
    const valid = await bcrypt.compare(password, student.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign({ studentId: student.id }, process.env.JWT_SECRET || 'secret', {
      expiresIn: '7d',
    });

    res.json({ student: { id: student.id, email: student.email, name: student.name }, token });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

// Get learning state
router.get('/learning-state', authenticate, async (req, res) => {
  try {
    const studentId = (req as any).studentId;
    const state = await knowledgeTracker.getLearningState(studentId);

    // Get learning path
    const learningPath = await curriculumEngine.getLearningPath(studentId, state.masteryMap);
    state.learningPath = learningPath;

    // Get locked concepts
    const allConcepts = Object.keys((await curriculumEngine.buildLearningGraph()).conceptMap);
    state.lockedConcepts = allConcepts.filter((cid) => !learningPath.includes(cid));

    res.json(state);
  } catch (error) {
    console.error('Error getting learning state:', error);
    res.status(500).json({ error: 'Failed to get learning state' });
  }
});

// Get current lesson
router.get('/current-lesson', authenticate, async (req, res) => {
  try {
    const studentId = (req as any).studentId;
    const state = await knowledgeTracker.getLearningState(studentId);

    let conceptId = state.currentConceptId;
    if (!conceptId) {
      // Get next concept
      conceptId = await curriculumEngine.getNextConcept(studentId, state.masteryMap);
      if (conceptId) {
        await knowledgeTracker.updateCurrentConcept(studentId, conceptId);
      }
    }

    if (!conceptId) {
      return res.json({ message: 'No more concepts to learn!' });
    }

    const teachingContext = await curriculumEngine.getConceptForTeaching(conceptId, studentId);
    const explanation = await aiTeachingEngine.explainConcept(
      teachingContext.concept,
      teachingContext.studentLevel,
      teachingContext.prerequisitesStatus,
      teachingContext.concept.commonMisconceptions
    );

    res.json({
      concept: teachingContext.concept,
      explanation: explanation.explanation,
      diagnosticQuestion: explanation.diagnosticQuestion,
      prerequisitesStatus: teachingContext.prerequisitesStatus,
      studentLevel: teachingContext.studentLevel,
    });
  } catch (error) {
    console.error('Error getting current lesson:', error);
    res.status(500).json({ error: 'Failed to get current lesson' });
  }
});

// Get game questions
router.get('/game-questions/:conceptId', authenticate, async (req, res) => {
  try {
    const studentId = (req as any).studentId;
    const { conceptId } = req.params;

    const difficulty = await assessmentEngine.getAdaptiveDifficulty(studentId, conceptId);
    const questions = await assessmentEngine.getGameQuestions(conceptId, difficulty, 5);

    res.json({ questions, difficulty });
  } catch (error) {
    console.error('Error getting game questions:', error);
    res.status(500).json({ error: 'Failed to get game questions' });
  }
});

// Submit game result
router.post('/game-result', authenticate, async (req, res) => {
  try {
    const studentId = (req as any).studentId;
    const gameResult = req.body;

    const mastery = await assessmentEngine.processGameResult(studentId, gameResult.conceptId, gameResult);

    // Award XP
    const xpAward = Math.round(gameResult.score / 10);
    const { xp, level, leveledUp } = await knowledgeTracker.awardXP(studentId, xpAward);

    // Update streak
    const streak = await knowledgeTracker.updateStreak(studentId);

    // Update learning plan
    const planUpdate = await learningPlanUpdater.updateAfterGame(
      studentId,
      gameResult.conceptId,
      mastery.masteryScore
    );

    res.json({
      mastery,
      xp,
      level,
      leveledUp,
      streak,
      planUpdate,
    });
  } catch (error) {
    console.error('Error processing game result:', error);
    res.status(500).json({ error: 'Failed to process game result' });
  }
});

// Ask doubt
router.post('/doubt', authenticate, async (req, res) => {
  try {
    const studentId = (req as any).studentId;
    const { question, conceptId } = req.body;

    const solution = await doubtSolver.solveDoubt(studentId, question, conceptId);

    res.json(solution);
  } catch (error) {
    console.error('Error solving doubt:', error);
    res.status(500).json({ error: 'Failed to solve doubt' });
  }
});

// Get learning analytics
router.get('/analytics', authenticate, async (req, res) => {
  try {
    const studentId = (req as any).studentId;
    const analytics = await knowledgeTracker.getLearningAnalytics(studentId);

    res.json(analytics);
  } catch (error) {
    console.error('Error getting analytics:', error);
    res.status(500).json({ error: 'Failed to get analytics' });
  }
});

export default router;

