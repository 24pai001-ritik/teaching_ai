import { Database } from '../database/db';
import { LearningState, ConceptMastery } from '../../../shared/types/index';

/**
 * Student Knowledge State Tracker
 * 
 * Manages student progress, mastery, and learning analytics
 */
export class KnowledgeTracker {
  private db: Database;

  constructor() {
    this.db = Database.getInstance();
  }

  /**
   * Get complete learning state for a student
   */
  async getLearningState(studentId: string): Promise<LearningState> {
    // Get student learning state
    const stateResult = await this.db.query(
      `SELECT * FROM student_learning_states WHERE student_id = $1`,
      [studentId]
    );

    if (stateResult.rows.length === 0) {
      // Initialize learning state
      await this.db.query(
        `INSERT INTO student_learning_states (student_id, xp, level, streak)
         VALUES ($1, 0, 1, 0)`,
        [studentId]
      );
    }

    const state = stateResult.rows[0] || { xp: 0, level: 1, streak: 0, badges: [] };

    // Get all mastery records
    const masteryResult = await this.db.query(
      `SELECT * FROM concept_mastery WHERE student_id = $1`,
      [studentId]
    );

    const masteryMap: Record<string, ConceptMastery> = {};
    masteryResult.rows.forEach((row: any) => {
      masteryMap[row.concept_id] = {
        conceptId: row.concept_id,
        masteryScore: row.mastery_score,
        confidenceScore: row.confidence_score,
        lastRevised: row.last_revised,
        attempts: row.attempts,
        errorPatterns: row.error_patterns || [],
        misconceptions: row.misconceptions || [],
      };
    });

    // Get completed concepts
    const completedResult = await this.db.query(
      `SELECT concept_id FROM completed_concepts WHERE student_id = $1`,
      [studentId]
    );
    const completedConcepts = completedResult.rows.map((r: any) => r.concept_id);

    return {
      studentId,
      currentConceptId: state.current_concept_id,
      completedConcepts,
      lockedConcepts: [], // Will be calculated by curriculum engine
      masteryMap,
      learningPath: [], // Will be calculated by curriculum engine
      xp: state.xp || 0,
      level: state.level || 1,
      streak: state.streak || 0,
      badges: state.badges || [],
    };
  }

  /**
   * Update mastery after learning activity
   */
  async updateMastery(
    studentId: string,
    conceptId: string,
    mastery: Partial<ConceptMastery>
  ): Promise<void> {
    const existing = await this.db.query(
      `SELECT * FROM concept_mastery WHERE student_id = $1 AND concept_id = $2`,
      [studentId, conceptId]
    );

    if (existing.rows.length > 0) {
      await this.db.query(
        `UPDATE concept_mastery 
         SET mastery_score = COALESCE($1, mastery_score),
             confidence_score = COALESCE($2, confidence_score),
             attempts = COALESCE($3, attempts),
             error_patterns = COALESCE($4, error_patterns),
             misconceptions = COALESCE($5, misconceptions),
             last_revised = CURRENT_TIMESTAMP,
             updated_at = CURRENT_TIMESTAMP
         WHERE student_id = $6 AND concept_id = $7`,
        [
          mastery.masteryScore,
          mastery.confidenceScore,
          mastery.attempts,
          mastery.errorPatterns ? JSON.stringify(mastery.errorPatterns) : null,
          mastery.misconceptions ? JSON.stringify(mastery.misconceptions) : null,
          studentId,
          conceptId,
        ]
      );
    } else {
      await this.db.query(
        `INSERT INTO concept_mastery 
         (student_id, concept_id, mastery_score, confidence_score, attempts, 
          error_patterns, misconceptions, last_revised)
         VALUES ($1, $2, $3, $4, $5, $6, $7, CURRENT_TIMESTAMP)`,
        [
          studentId,
          conceptId,
          mastery.masteryScore || 0,
          mastery.confidenceScore || 0,
          mastery.attempts || 0,
          mastery.errorPatterns ? JSON.stringify(mastery.errorPatterns) : [],
          mastery.misconceptions ? JSON.stringify(mastery.misconceptions) : [],
        ]
      );
    }
  }

  /**
   * Mark concept as completed
   */
  async markConceptCompleted(studentId: string, conceptId: string): Promise<void> {
    await this.db.query(
      `INSERT INTO completed_concepts (student_id, concept_id)
       VALUES ($1, $2)
       ON CONFLICT (student_id, concept_id) DO NOTHING`,
      [studentId, conceptId]
    );
  }

  /**
   * Update current concept
   */
  async updateCurrentConcept(studentId: string, conceptId: string | null): Promise<void> {
    await this.db.query(
      `UPDATE student_learning_states 
       SET current_concept_id = $1, updated_at = CURRENT_TIMESTAMP
       WHERE student_id = $2`,
      [conceptId, studentId]
    );
  }

  /**
   * Award XP and update level
   */
  async awardXP(studentId: string, xpAmount: number): Promise<{ xp: number; level: number; leveledUp: boolean }> {
    const stateResult = await this.db.query(
      `SELECT xp, level FROM student_learning_states WHERE student_id = $1`,
      [studentId]
    );

    const currentXP = stateResult.rows[0]?.xp || 0;
    const currentLevel = stateResult.rows[0]?.level || 1;
    const newXP = currentXP + xpAmount;

    // Calculate level (100 XP per level, exponential after level 10)
    const calculateLevel = (xp: number): number => {
      if (xp < 1000) return Math.floor(xp / 100) + 1;
      return Math.floor(10 + Math.sqrt((xp - 1000) / 50)) + 1;
    };

    const newLevel = calculateLevel(newXP);
    const leveledUp = newLevel > currentLevel;

    await this.db.query(
      `UPDATE student_learning_states 
       SET xp = $1, level = $2, updated_at = CURRENT_TIMESTAMP
       WHERE student_id = $3`,
      [newXP, newLevel, studentId]
    );

    return { xp: newXP, level: newLevel, leveledUp };
  }

  /**
   * Update streak
   */
  async updateStreak(studentId: string): Promise<number> {
    const stateResult = await this.db.query(
      `SELECT streak, updated_at FROM student_learning_states WHERE student_id = $1`,
      [studentId]
    );

    const currentStreak = stateResult.rows[0]?.streak || 0;
    const lastUpdated = stateResult.rows[0]?.updated_at;

    let newStreak = currentStreak;

    if (lastUpdated) {
      const lastDate = new Date(lastUpdated);
      const today = new Date();
      const daysDiff = Math.floor((today.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24));

      if (daysDiff === 0) {
        // Same day, no change
        newStreak = currentStreak;
      } else if (daysDiff === 1) {
        // Consecutive day
        newStreak = currentStreak + 1;
      } else {
        // Streak broken
        newStreak = 1;
      }
    } else {
      // First time
      newStreak = 1;
    }

    await this.db.query(
      `UPDATE student_learning_states 
       SET streak = $1, updated_at = CURRENT_TIMESTAMP
       WHERE student_id = $2`,
      [newStreak, studentId]
    );

    return newStreak;
  }

  /**
   * Award badge
   */
  async awardBadge(studentId: string, badgeName: string): Promise<void> {
    const stateResult = await this.db.query(
      `SELECT badges FROM student_learning_states WHERE student_id = $1`,
      [studentId]
    );

    const currentBadges = stateResult.rows[0]?.badges || [];
    if (!currentBadges.includes(badgeName)) {
      const newBadges = [...currentBadges, badgeName];
      await this.db.query(
        `UPDATE student_learning_states 
         SET badges = $1, updated_at = CURRENT_TIMESTAMP
         WHERE student_id = $2`,
        [JSON.stringify(newBadges), studentId]
      );
    }
  }

  /**
   * Get concepts needing revision (forgetting curve)
   */
  async getConceptsNeedingRevision(studentId: string): Promise<string[]> {
    const result = await this.db.query(
      `SELECT concept_id, mastery_score, last_revised 
       FROM concept_mastery 
       WHERE student_id = $1 
       AND mastery_score >= 60
       AND last_revised < CURRENT_TIMESTAMP - INTERVAL '7 days'
       ORDER BY last_revised ASC
       LIMIT 5`,
      [studentId]
    );

    return result.rows.map((r: any) => r.concept_id);
  }

  /**
   * Get learning analytics
   */
  async getLearningAnalytics(studentId: string): Promise<{
    totalConceptsLearned: number;
    averageMastery: number;
    totalXP: number;
    currentLevel: number;
    streak: number;
    badges: string[];
    conceptsByMastery: {
      mastered: number; // >= 85
      learning: number; // 40-84
      struggling: number; // < 40
    };
  }> {
    const state = await this.getLearningState(studentId);
    const masteryScores = Object.values(state.masteryMap).map((m) => m.masteryScore);
    const averageMastery =
      masteryScores.length > 0
        ? masteryScores.reduce((sum, score) => sum + score, 0) / masteryScores.length
        : 0;

    const conceptsByMastery = {
      mastered: masteryScores.filter((s) => s >= 85).length,
      learning: masteryScores.filter((s) => s >= 40 && s < 85).length,
      struggling: masteryScores.filter((s) => s < 40).length,
    };

    return {
      totalConceptsLearned: state.completedConcepts.length,
      averageMastery: Math.round(averageMastery),
      totalXP: state.xp,
      currentLevel: state.level,
      streak: state.streak,
      badges: state.badges,
      conceptsByMastery,
    };
  }
}

