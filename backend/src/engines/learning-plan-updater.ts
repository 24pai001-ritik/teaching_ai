import { Database } from '../database/db';
import { CurriculumEngine } from './curriculum-engine';
import { KnowledgeTracker } from './knowledge-tracker';
import { AssessmentEngine } from './assessment-engine';
import { LearningPlanUpdate } from '../../../shared/types/index';

/**
 * Learning Plan Update Logic
 * 
 * Automatically updates learning plan based on student performance
 */
export class LearningPlanUpdater {
  private db: Database;
  private curriculumEngine: CurriculumEngine;
  private knowledgeTracker: KnowledgeTracker;
  private assessmentEngine: AssessmentEngine;

  constructor() {
    this.db = Database.getInstance();
    this.curriculumEngine = new CurriculumEngine();
    this.knowledgeTracker = new KnowledgeTracker();
    this.assessmentEngine = new AssessmentEngine();
  }

  /**
   * Update learning plan after game result
   */
  async updateAfterGame(
    studentId: string,
    conceptId: string,
    masteryScore: number
  ): Promise<LearningPlanUpdate> {
    const changes: LearningPlanUpdate['changes'] = [];

    if (masteryScore < 60) {
      // Low mastery - add revision and reduce difficulty
      changes.push({
        type: 'add-revision',
        conceptId,
        details: 'Mastery score below 60%, adding revision lesson',
      });

      changes.push({
        type: 'reduce-difficulty',
        conceptId,
        details: 'Reducing game difficulty for better learning',
      });
    } else if (masteryScore >= 85) {
      // High mastery - unlock next concept
      const state = await this.knowledgeTracker.getLearningState(studentId);
      const nextConcept = await this.curriculumEngine.getNextConcept(studentId, state.masteryMap);

      if (nextConcept) {
        changes.push({
          type: 'unlock-concept',
          conceptId: nextConcept,
          details: 'Prerequisites mastered, unlocking next concept',
        });

        // Mark current concept as completed
        await this.knowledgeTracker.markConceptCompleted(studentId, conceptId);
        await this.knowledgeTracker.updateCurrentConcept(studentId, nextConcept);
      }
    }

    // Save update
    if (changes.length > 0) {
      await this.db.query(
        `INSERT INTO learning_plan_updates (student_id, reason, changes)
         VALUES ($1, $2, $3)`,
        [studentId, 'game-result', JSON.stringify(changes)]
      );
    }

    return {
      studentId,
      reason: 'game-result',
      changes,
      timestamp: new Date(),
    };
  }

  /**
   * Update learning plan after multiple wrong answers
   */
  async updateAfterWrongAnswers(
    studentId: string,
    conceptId: string,
    wrongAnswerCount: number
  ): Promise<LearningPlanUpdate> {
    const changes: LearningPlanUpdate['changes'] = [];

    if (wrongAnswerCount >= 3) {
      // Too many wrong answers - add prerequisite review
      const conceptResult = await this.db.query(
        `SELECT * FROM concepts WHERE id = $1`,
        [conceptId]
      );

      if (conceptResult.rows.length > 0) {
        const concept = conceptResult.rows[0];
        const prereqResult = await this.db.query(
          `SELECT prerequisite_id FROM concept_prerequisites WHERE concept_id = $1`,
          [conceptId]
        );

        const prerequisites = prereqResult.rows.map((r: any) => r.prerequisite_id);

        if (prerequisites.length > 0) {
          // Check which prerequisites need review
          const state = await this.knowledgeTracker.getLearningState(studentId);
          const weakPrerequisites = prerequisites.filter((prereqId) => {
            const mastery = state.masteryMap[prereqId];
            return !mastery || mastery.masteryScore < 85;
          });

          if (weakPrerequisites.length > 0) {
            changes.push({
              type: 'add-prerequisite',
              conceptId: weakPrerequisites[0],
              details: 'Review prerequisite concept to strengthen foundation',
            });
          }
        }

        changes.push({
          type: 'add-revision',
          conceptId,
          details: 'Multiple wrong answers detected, adding revision',
        });
      }
    }

    if (changes.length > 0) {
      await this.db.query(
        `INSERT INTO learning_plan_updates (student_id, reason, changes)
         VALUES ($1, $2, $3)`,
        [studentId, 'wrong-answers', JSON.stringify(changes)]
      );
    }

    return {
      studentId,
      reason: 'wrong-answers',
      changes,
      timestamp: new Date(),
    };
  }

  /**
   * Update learning plan after inactivity
   */
  async updateAfterInactivity(
    studentId: string,
    daysInactive: number
  ): Promise<LearningPlanUpdate> {
    const changes: LearningPlanUpdate['changes'] = [];

    if (daysInactive >= 7) {
      // Long inactivity - suggest revision
      const conceptsNeedingRevision = await this.knowledgeTracker.getConceptsNeedingRevision(studentId);

      if (conceptsNeedingRevision.length > 0) {
        changes.push({
          type: 'add-revision',
          conceptId: conceptsNeedingRevision[0],
          details: 'Long inactivity detected, adding revision to refresh memory',
        });
      }
    }

    if (changes.length > 0) {
      await this.db.query(
        `INSERT INTO learning_plan_updates (student_id, reason, changes)
         VALUES ($1, $2, $3)`,
        [studentId, 'inactivity', JSON.stringify(changes)]
      );
    }

    return {
      studentId,
      reason: 'inactivity',
      changes,
      timestamp: new Date(),
    };
  }

  /**
   * Update learning plan based on doubt patterns
   */
  async updateAfterDoubtPattern(
    studentId: string,
    conceptId: string,
    doubtCount: number
  ): Promise<LearningPlanUpdate> {
    const changes: LearningPlanUpdate['changes'] = [];

    if (doubtCount >= 3) {
      // Multiple doubts on same concept - needs more explanation
      changes.push({
        type: 'add-revision',
        conceptId,
        details: 'Multiple doubts detected, adding detailed revision',
      });

      changes.push({
        type: 'reduce-difficulty',
        conceptId,
        details: 'Reducing complexity to improve understanding',
      });
    }

    if (changes.length > 0) {
      await this.db.query(
        `INSERT INTO learning_plan_updates (student_id, reason, changes)
         VALUES ($1, $2, $3)`,
        [studentId, 'doubt-pattern', JSON.stringify(changes)]
      );
    }

    return {
      studentId,
      reason: 'doubt-pattern',
      changes,
      timestamp: new Date(),
    };
  }

  /**
   * Get pending learning plan updates
   */
  async getPendingUpdates(studentId: string): Promise<LearningPlanUpdate[]> {
    const result = await this.db.query(
      `SELECT * FROM learning_plan_updates 
       WHERE student_id = $1 
       ORDER BY created_at DESC 
       LIMIT 10`,
      [studentId]
    );

    return result.rows.map((row: any) => ({
      studentId: row.student_id,
      reason: row.reason,
      changes: row.changes,
      timestamp: row.created_at,
    }));
  }
}

