// Shared types between frontend and backend

export type StudentLevel = 'beginner' | 'intermediate' | 'advanced';

export type ConceptMastery = {
  conceptId: string;
  masteryScore: number; // 0-100
  confidenceScore: number; // 0-100
  lastRevised: Date;
  attempts: number;
  errorPatterns: string[];
  misconceptions: string[];
};

export type LearningState = {
  studentId: string;
  currentConceptId: string | null;
  completedConcepts: string[];
  lockedConcepts: string[];
  masteryMap: Record<string, ConceptMastery>;
  learningPath: string[]; // Ordered concept IDs
  xp: number;
  level: number;
  streak: number;
  badges: string[];
};

export type Concept = {
  id: string;
  chapterId: string;
  topicId: string;
  title: string;
  definition: string;
  examples: string[];
  visualExplanation?: string;
  commonMisconceptions: string[];
  prerequisites: string[]; // Concept IDs
  difficulty: 'easy' | 'medium' | 'hard';
  estimatedTime: number; // minutes
  learningObjectives: string[];
};

export type Chapter = {
  id: string;
  number: number;
  title: string;
  description: string;
  topics: Topic[];
};

export type Topic = {
  id: string;
  chapterId: string;
  title: string;
  concepts: Concept[];
};

export type LearningGraph = {
  chapters: Chapter[];
  conceptMap: Record<string, Concept>;
  dependencyGraph: Record<string, string[]>; // conceptId -> prerequisite IDs
};

export type GameType = 'mcq' | 'drag-drop' | 'concept-match' | 'scenario' | 'timed-challenge';

export type GameQuestion = {
  id: string;
  conceptId: string;
  type: GameType;
  question: string;
  options?: string[];
  correctAnswer: string | string[];
  explanation: string;
  difficulty: number; // 1-5
  timeLimit?: number; // seconds
};

export type GameResult = {
  gameId: string;
  conceptId: string;
  score: number; // 0-100
  timeSpent: number; // seconds
  correctAnswers: number;
  totalQuestions: number;
  errorAnalysis: {
    wrongAnswers: Array<{
      questionId: string;
      studentAnswer: string;
      correctAnswer: string;
      misconceptionType?: string;
    }>;
  };
};

export type AITeachingSession = {
  sessionId: string;
  conceptId: string;
  studentId: string;
  mode: 'explain' | 'ask' | 'correct' | 'reinforce' | 'revise';
  messages: Array<{
    role: 'teacher' | 'student';
    content: string;
    timestamp: Date;
  }>;
  studentLevel: StudentLevel;
  checkpoints: Array<{
    question: string;
    studentAnswer?: string;
    correct: boolean;
  }>;
};

export type Doubt = {
  id: string;
  studentId: string;
  question: string;
  conceptId?: string;
  category: 'conceptual' | 'numerical' | 'definition' | 'why' | 'exam-oriented';
  resolved: boolean;
  aiResponse?: string;
  linkedConcepts: string[];
  timestamp: Date;
};

export type LearningPlanUpdate = {
  studentId: string;
  reason: 'game-result' | 'wrong-answers' | 'inactivity' | 'doubt-pattern';
  changes: Array<{
    type: 'add-revision' | 'reduce-difficulty' | 'unlock-concept' | 'add-prerequisite';
    conceptId: string;
    details: string;
  }>;
  timestamp: Date;
};

