import { Database } from '../database/db';
import { GameQuestion, GameResult, GameType, ConceptMastery } from '../../../shared/types/index';

/**
 * Game-based Assessment Engine
 * 
 * Manages game questions, scoring, and error analysis
 */
export class AssessmentEngine {
  private db: Database;

  constructor() {
    this.db = Database.getInstance();
  }

  /**
   * Get game questions for a concept
   */
  async getGameQuestions(
    conceptId: string,
    difficulty: number = 3,
    count: number = 5
  ): Promise<GameQuestion[]> {
    const result = await this.db.query(
      `SELECT * FROM game_questions 
       WHERE concept_id = $1 
       AND difficulty BETWEEN $2 - 1 AND $2 + 1
       ORDER BY RANDOM()
       LIMIT $3`,
      [conceptId, difficulty, count]
    );

    return result.rows.map((row: any) => ({
      id: row.id,
      conceptId: row.concept_id,
      type: row.type as GameType,
      question: row.question,
      options: row.options || [],
      correctAnswer: row.correct_answer,
      explanation: row.explanation,
      difficulty: row.difficulty,
      timeLimit: row.time_limit,
    }));
  }

  /**
   * Calculate mastery score using simplified IRT
   */
  calculateMasteryScore(
    correctAnswers: number,
    totalQuestions: number,
    averageDifficulty: number,
    timeSpent: number,
    expectedTime: number
  ): number {
    // Base score from correctness
    const correctnessScore = (correctAnswers / totalQuestions) * 100;

    // Difficulty adjustment (harder questions = more weight)
    const difficultyWeight = 1 + (averageDifficulty - 3) * 0.1;

    // Time efficiency bonus (faster = better, but not too fast)
    let timeBonus = 0;
    if (timeSpent <= expectedTime * 0.8) {
      timeBonus = 10; // Fast and accurate
    } else if (timeSpent <= expectedTime) {
      timeBonus = 5;
    } else if (timeSpent > expectedTime * 1.5) {
      timeBonus = -5; // Too slow might indicate confusion
    }

    // Calculate final mastery score
    let masteryScore = correctnessScore * difficultyWeight + timeBonus;
    masteryScore = Math.max(0, Math.min(100, masteryScore)); // Clamp to 0-100

    return Math.round(masteryScore);
  }

  /**
   * Analyze errors and detect misconceptions
   */
  async analyzeErrors(
    conceptId: string,
    wrongAnswers: Array<{
      questionId: string;
      studentAnswer: string;
      correctAnswer: string;
    }>
  ): Promise<{
    misconceptionTypes: string[];
    errorPatterns: string[];
    recommendations: string[];
  }> {
    // Get concept details
    const conceptResult = await this.db.query(
      `SELECT common_misconceptions FROM concepts WHERE id = $1`,
      [conceptId]
    );
    const concept = conceptResult.rows[0];
    const commonMisconceptions = concept?.common_misconceptions || [];

    // Analyze wrong answers
    const misconceptionTypes: string[] = [];
    const errorPatterns: string[] = [];

    for (const wrongAnswer of wrongAnswers) {
      // Check if answer matches any common misconception
      const matchedMisconception = commonMisconceptions.find((mc: string) =>
        wrongAnswer.studentAnswer.toLowerCase().includes(mc.toLowerCase()) ||
        mc.toLowerCase().includes(wrongAnswer.studentAnswer.toLowerCase())
      );

      if (matchedMisconception) {
        misconceptionTypes.push(matchedMisconception);
      }

      // Pattern analysis
      if (wrongAnswer.studentAnswer.length < 5) {
        errorPatterns.push('very_short_answer');
      } else if (wrongAnswer.studentAnswer.toLowerCase().includes('dont know')) {
        errorPatterns.push('uncertainty');
      } else if (wrongAnswer.studentAnswer.toLowerCase().includes('maybe')) {
        errorPatterns.push('low_confidence');
      }
    }

    // Generate recommendations
    const recommendations: string[] = [];
    if (misconceptionTypes.length > 0) {
      recommendations.push('Address specific misconceptions through targeted explanation');
    }
    if (errorPatterns.includes('very_short_answer')) {
      recommendations.push('Student may need more encouragement to elaborate');
    }
    if (errorPatterns.includes('uncertainty') || errorPatterns.includes('low_confidence')) {
      recommendations.push('Build confidence through simpler questions and positive reinforcement');
    }

    return {
      misconceptionTypes: [...new Set(misconceptionTypes)],
      errorPatterns: [...new Set(errorPatterns)],
      recommendations,
    };
  }

  /**
   * Process game result and update mastery
   */
  async processGameResult(
    studentId: string,
    conceptId: string,
    gameResult: GameResult
  ): Promise<ConceptMastery> {
    // Calculate mastery score
    const questions = await this.db.query(
      `SELECT difficulty, time_limit FROM game_questions 
       WHERE id = ANY($1::uuid[])`,
      [gameResult.errorAnalysis.wrongAnswers.map((w) => w.questionId)]
    );

    const averageDifficulty =
      questions.rows.reduce((sum, q) => sum + q.difficulty, 0) / questions.rows.length || 3;
    const expectedTime =
      questions.rows.reduce((sum, q) => sum + (q.time_limit || 30), 0) || 150;

    const masteryScore = this.calculateMasteryScore(
      gameResult.correctAnswers,
      gameResult.totalQuestions,
      averageDifficulty,
      gameResult.timeSpent,
      expectedTime
    );

    // Analyze errors
    const errorAnalysis = await this.analyzeErrors(conceptId, gameResult.errorAnalysis.wrongAnswers);

    // Calculate confidence score (based on speed and consistency)
    const timeRatio = gameResult.timeSpent / expectedTime;
    const speedScore = timeRatio <= 1 ? 100 - (timeRatio * 20) : Math.max(0, 100 - (timeRatio * 30));
    const confidenceScore = Math.round((masteryScore * 0.7 + speedScore * 0.3));

    // Get or create mastery record
    const existingMastery = await this.db.query(
      `SELECT * FROM concept_mastery WHERE student_id = $1 AND concept_id = $2`,
      [studentId, conceptId]
    );

    if (existingMastery.rows.length > 0) {
      // Update existing mastery
      const currentMastery = existingMastery.rows[0];
      const newAttempts = currentMastery.attempts + 1;
      
      // Weighted average for mastery score (recent attempts weighted more)
      const updatedMasteryScore = Math.round(
        (currentMastery.mastery_score * 0.6 + masteryScore * 0.4)
      );

      // Update misconceptions
      const updatedMisconceptions = [
        ...new Set([
          ...(currentMastery.misconceptions || []),
          ...errorAnalysis.misconceptionTypes,
        ]),
      ];

      await this.db.query(
        `UPDATE concept_mastery 
         SET mastery_score = $1, 
             confidence_score = $2,
             attempts = $3,
             error_patterns = $4,
             misconceptions = $5,
             last_revised = CURRENT_TIMESTAMP,
             updated_at = CURRENT_TIMESTAMP
         WHERE student_id = $6 AND concept_id = $7`,
        [
          updatedMasteryScore,
          confidenceScore,
          newAttempts,
          JSON.stringify(errorAnalysis.errorPatterns),
          JSON.stringify(updatedMisconceptions),
          studentId,
          conceptId,
        ]
      );
    } else {
      // Create new mastery record
      await this.db.query(
        `INSERT INTO concept_mastery 
         (student_id, concept_id, mastery_score, confidence_score, attempts, 
          error_patterns, misconceptions, last_revised)
         VALUES ($1, $2, $3, $4, $5, $6, $7, CURRENT_TIMESTAMP)`,
        [
          studentId,
          conceptId,
          masteryScore,
          confidenceScore,
          1,
          JSON.stringify(errorAnalysis.errorPatterns),
          JSON.stringify(errorAnalysis.misconceptionTypes),
        ]
      );
    }

    // Save game session
    await this.db.query(
      `INSERT INTO game_sessions 
       (student_id, concept_id, score, time_spent, correct_answers, 
        total_questions, error_analysis)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        studentId,
        conceptId,
        masteryScore,
        gameResult.timeSpent,
        gameResult.correctAnswers,
        gameResult.totalQuestions,
        JSON.stringify(gameResult.errorAnalysis),
      ]
    );

    // Return updated mastery
    const updatedMastery = await this.db.query(
      `SELECT * FROM concept_mastery WHERE student_id = $1 AND concept_id = $2`,
      [studentId, conceptId]
    );

    const mastery = updatedMastery.rows[0];
    return {
      conceptId,
      masteryScore: mastery.mastery_score,
      confidenceScore: mastery.confidence_score,
      lastRevised: mastery.last_revised,
      attempts: mastery.attempts,
      errorPatterns: mastery.error_patterns || [],
      misconceptions: mastery.misconceptions || [],
    };
  }

  /**
   * Generate adaptive difficulty for next game
   */
  async getAdaptiveDifficulty(
    studentId: string,
    conceptId: string
  ): Promise<number> {
    const masteryResult = await this.db.query(
      `SELECT mastery_score, confidence_score FROM concept_mastery 
       WHERE student_id = $1 AND concept_id = $2`,
      [studentId, conceptId]
    );

    if (masteryResult.rows.length === 0) {
      return 2; // Start with medium-easy
    }

    const mastery = masteryResult.rows[0];
    const avgScore = (mastery.mastery_score + mastery.confidence_score) / 2;

    if (avgScore >= 80) {
      return 4; // Hard
    } else if (avgScore >= 60) {
      return 3; // Medium
    } else if (avgScore >= 40) {
      return 2; // Medium-easy
    } else {
      return 1; // Easy
    }
  }
}

