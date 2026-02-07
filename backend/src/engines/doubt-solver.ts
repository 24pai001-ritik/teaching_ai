import { GoogleGenerativeAI } from '@google/generative-ai';
import { Database } from '../database/db';
import { CurriculumEngine } from './curriculum-engine';
import { KnowledgeTracker } from './knowledge-tracker';
import { Doubt } from '../../../shared/types/index';

/**
 * Doubt Solver AI
 * 
 * Intelligently resolves student doubts with context awareness
 */
export class DoubtSolver {
  private genAI: GoogleGenerativeAI;
  private model: any;
  private db: Database;
  private curriculumEngine: CurriculumEngine;
  private knowledgeTracker: KnowledgeTracker;

  constructor() {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY is not set');
    }
    this.genAI = new GoogleGenerativeAI(apiKey);
    this.model = this.genAI.getGenerativeModel({ model: 'gemini-pro' });
    this.db = Database.getInstance();
    this.curriculumEngine = new CurriculumEngine();
    this.knowledgeTracker = new KnowledgeTracker();
  }

  /**
   * Categorize doubt
   */
  private categorizeDoubt(question: string): 'conceptual' | 'numerical' | 'definition' | 'why' | 'exam-oriented' {
    const lowerQuestion = question.toLowerCase();

    if (lowerQuestion.includes('why') || lowerQuestion.includes('how does') || lowerQuestion.includes('what causes')) {
      return 'why';
    }
    if (/\d+/.test(question) || lowerQuestion.includes('calculate') || lowerQuestion.includes('solve')) {
      return 'numerical';
    }
    if (lowerQuestion.includes('what is') || lowerQuestion.includes('define') || lowerQuestion.includes('meaning')) {
      return 'definition';
    }
    if (lowerQuestion.includes('exam') || lowerQuestion.includes('test') || lowerQuestion.includes('important')) {
      return 'exam-oriented';
    }
    return 'conceptual';
  }

  /**
   * Check if concept is accessible to student
   */
  private async checkConceptAccessibility(
    studentId: string,
    conceptId: string
  ): Promise<{ accessible: boolean; reason?: string }> {
    const state = await this.knowledgeTracker.getLearningState(studentId);
    const masteryMap = state.masteryMap;

    // Check if concept exists in curriculum
    const conceptResult = await this.db.query(
      `SELECT * FROM concepts WHERE id = $1`,
      [conceptId]
    );

    if (conceptResult.rows.length === 0) {
      return { accessible: false, reason: 'Concept not found in curriculum' };
    }

    const concept = conceptResult.rows[0];

    // Check prerequisites
    const prereqResult = await this.db.query(
      `SELECT prerequisite_id FROM concept_prerequisites WHERE concept_id = $1`,
      [conceptId]
    );

    const prerequisites = prereqResult.rows.map((r: any) => r.prerequisite_id);
    const unmetPrerequisites = prerequisites.filter((prereqId) => {
      const prereqMastery = masteryMap[prereqId];
      return !prereqMastery || prereqMastery.masteryScore < 85;
    });

    if (unmetPrerequisites.length > 0) {
      const prereqNames = await Promise.all(
        unmetPrerequisites.map(async (prereqId) => {
          const prereqResult = await this.db.query(
            `SELECT title FROM concepts WHERE id = $1`,
            [prereqId]
          );
          return prereqResult.rows[0]?.title || 'Unknown';
        })
      );

      return {
        accessible: false,
        reason: `You need to master these concepts first: ${prereqNames.join(', ')}`,
      };
    }

    return { accessible: true };
  }

  /**
   * Find related concepts from doubt question
   */
  private async findRelatedConcepts(question: string): Promise<string[]> {
    // Simple keyword matching (in production, use vector search)
    const keywords = question.toLowerCase().split(/\s+/).filter((w) => w.length > 3);

    const result = await this.db.query(
      `SELECT id, title, definition FROM concepts 
       WHERE LOWER(title) LIKE ANY($1::text[]) 
       OR LOWER(definition) LIKE ANY($1::text[])
       LIMIT 5`,
      [keywords.map((k) => `%${k}%`)]
    );

    return result.rows.map((r: any) => r.id);
  }

  /**
   * Solve doubt with AI
   */
  async solveDoubt(
    studentId: string,
    question: string,
    conceptId?: string
  ): Promise<{
    answer: string;
    linkedConcepts: string[];
    category: string;
    shouldLearnFirst?: string[];
  }> {
    const category = this.categorizeDoubt(question);

    // Find related concepts if not provided
    let relatedConcepts = conceptId ? [conceptId] : await this.findRelatedConcepts(question);
    if (relatedConcepts.length === 0) {
      relatedConcepts = [conceptId!].filter(Boolean);
    }

    // Check accessibility
    const accessibilityChecks = await Promise.all(
      relatedConcepts.map((cid) => this.checkConceptAccessibility(studentId, cid))
    );

    const inaccessibleConcepts = relatedConcepts.filter(
      (_, idx) => !accessibilityChecks[idx].accessible
    );

    // Get student's current learning state
    const state = await this.knowledgeTracker.getLearningState(studentId);
    const currentConcept = state.currentConceptId;

    // Build context for AI
    let context = '';
    if (currentConcept) {
      const currentConceptResult = await this.db.query(
        `SELECT title FROM concepts WHERE id = $1`,
        [currentConcept]
      );
      if (currentConceptResult.rows.length > 0) {
        context += `Student is currently learning: ${currentConceptResult.rows[0].title}\n`;
      }
    }

    if (inaccessibleConcepts.length > 0) {
      context += `Note: Some concepts related to this question haven't been taught yet. `;
      context += `Guide the student to learn prerequisites first.\n`;
    }

    // Get concept details for accessible concepts
    const accessibleConcepts = relatedConcepts.filter(
      (_, idx) => accessibilityChecks[idx].accessible
    );

    let conceptContext = '';
    if (accessibleConcepts.length > 0) {
      const conceptsResult = await this.db.query(
        `SELECT title, definition FROM concepts WHERE id = ANY($1::uuid[])`,
        [accessibleConcepts]
      );
      conceptContext = conceptsResult.rows
        .map((c: any) => `${c.title}: ${c.definition}`)
        .join('\n');
    }

    // Build AI prompt
    const prompt = `You are a Class 7 Science teacher helping a student with a doubt.

CRITICAL RULES:
1. Use simple English with optional Hinglish
2. Grade-appropriate vocabulary (Class 7 level only)
3. Never directly jump to advanced answers
4. Link back to learning plan if possible
5. Use diagrams/visual descriptions if helpful
6. If prerequisite concepts are missing, guide them to learn those first
7. Be encouraging and supportive
8. Strictly NCERT-aligned content only

Student's Question: ${question}

Question Category: ${category}

${context}

${conceptContext ? `Related Concepts:\n${conceptContext}\n` : ''}

${inaccessibleConcepts.length > 0 ? `IMPORTANT: The student hasn't learned all prerequisites yet. Gently guide them to learn those concepts first before answering this question fully.\n` : ''}

Instructions:
1. If prerequisites are missing, explain what they need to learn first (don't answer the question yet)
2. If all prerequisites are met, answer the question clearly and simply
3. Use 1-2 relatable examples
4. Ask 1 clarifying question if the doubt is vague
5. Keep answer concise (2-3 paragraphs max)
6. Connect to what they're currently learning if relevant

Generate your response:`;

    try {
      const result = await this.model.generateContent(prompt);
      const response = await result.response;
      const answer = response.text();

      // Determine if prerequisites need to be learned first
      const shouldLearnFirst =
        inaccessibleConcepts.length > 0
          ? await Promise.all(
              inaccessibleConcepts.map(async (cid) => {
                const cResult = await this.db.query(
                  `SELECT title FROM concepts WHERE id = $1`,
                  [cid]
                );
                return cResult.rows[0]?.title || 'Unknown';
              })
            )
          : undefined;

      // Save doubt to database
      await this.db.query(
        `INSERT INTO doubts 
         (student_id, question, concept_id, category, ai_response, linked_concepts, resolved)
         VALUES ($1, $2, $3, $4, $5, $6, true)`,
        [
          studentId,
          question,
          relatedConcepts[0] || null,
          category,
          answer,
          JSON.stringify(relatedConcepts),
        ]
      );

      return {
        answer,
        linkedConcepts: relatedConcepts,
        category,
        shouldLearnFirst,
      };
    } catch (error) {
      console.error('Error solving doubt:', error);
      throw new Error('Failed to solve doubt');
    }
  }

  /**
   * Get doubt history for a student
   */
  async getDoubtHistory(studentId: string, limit: number = 10): Promise<Doubt[]> {
    const result = await this.db.query(
      `SELECT * FROM doubts 
       WHERE student_id = $1 
       ORDER BY created_at DESC 
       LIMIT $2`,
      [studentId, limit]
    );

    return result.rows.map((row: any) => ({
      id: row.id,
      studentId: row.student_id,
      question: row.question,
      conceptId: row.concept_id,
      category: row.category,
      resolved: row.resolved,
      aiResponse: row.ai_response,
      linkedConcepts: row.linked_concepts || [],
      timestamp: row.created_at,
    }));
  }
}

