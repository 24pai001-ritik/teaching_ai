import { Database } from '../database/db';
import { Concept, Chapter, Topic, LearningGraph, ConceptMastery } from '../../../shared/types/index';

/**
 * Curriculum & Lesson Planning Engine
 * 
 * Manages the learning graph (DAG) and determines learning order
 * using topological sorting based on prerequisites.
 */
export class CurriculumEngine {
  private db: Database;
  private learningGraph: LearningGraph | null = null;

  constructor() {
    this.db = Database.getInstance();
  }

  /**
   * Build the complete learning graph from database
   */
  async buildLearningGraph(): Promise<LearningGraph> {
    // Load chapters
    const chaptersResult = await this.db.query(`
      SELECT * FROM chapters ORDER BY order_index
    `);
    const chapters = chaptersResult.rows;

    // Load topics
    const topicsResult = await this.db.query(`
      SELECT * FROM topics ORDER BY order_index
    `);
    const topics = topicsResult.rows;

    // Load concepts
    const conceptsResult = await this.db.query(`
      SELECT * FROM concepts ORDER BY order_index
    `);
    const concepts = conceptsResult.rows;

    // Load prerequisites
    const prereqResult = await this.db.query(`
      SELECT concept_id, prerequisite_id FROM concept_prerequisites
    `);
    const prerequisites = prereqResult.rows;

    // Build concept map
    const conceptMap: Record<string, Concept> = {};
    const dependencyGraph: Record<string, string[]> = {};

    concepts.forEach((c: any) => {
      conceptMap[c.id] = {
        id: c.id,
        chapterId: c.chapter_id,
        topicId: c.topic_id,
        title: c.title,
        definition: c.definition,
        examples: c.examples || [],
        visualExplanation: c.visual_explanation,
        commonMisconceptions: c.common_misconceptions || [],
        prerequisites: [],
        difficulty: c.difficulty,
        estimatedTime: c.estimated_time,
        learningObjectives: c.learning_objectives || [],
      };
      dependencyGraph[c.id] = [];
    });

    // Build prerequisite relationships
    prerequisites.forEach((prereq: any) => {
      if (conceptMap[prereq.concept_id]) {
        conceptMap[prereq.concept_id].prerequisites.push(prereq.prerequisite_id);
        dependencyGraph[prereq.concept_id].push(prereq.prerequisite_id);
      }
    });

    // Build chapter structure
    const chapterMap: Record<string, Chapter> = {};
    chapters.forEach((ch: any) => {
      chapterMap[ch.id] = {
        id: ch.id,
        number: ch.number,
        title: ch.title,
        description: ch.description,
        topics: [],
      };
    });

    // Build topic structure
    const topicMap: Record<string, Topic> = {};
    topics.forEach((t: any) => {
      topicMap[t.id] = {
        id: t.id,
        chapterId: t.chapter_id,
        title: t.title,
        concepts: [],
      };
    });

    // Assign concepts to topics
    concepts.forEach((c: any) => {
      if (topicMap[c.topic_id]) {
        topicMap[c.topic_id].concepts.push(conceptMap[c.id]);
      }
    });

    // Assign topics to chapters
    topics.forEach((t: any) => {
      if (chapterMap[t.chapter_id]) {
        chapterMap[t.chapter_id].topics.push(topicMap[t.id]);
      }
    });

    this.learningGraph = {
      chapters: Object.values(chapterMap).sort((a, b) => a.number - b.number),
      conceptMap,
      dependencyGraph,
    };

    return this.learningGraph;
  }

  /**
   * Topological sort to determine learning order
   */
  topologicalSort(dependencyGraph: Record<string, string[]>): string[] {
    const inDegree: Record<string, number> = {};
    const queue: string[] = [];
    const result: string[] = [];

    // Initialize in-degree
    Object.keys(dependencyGraph).forEach((conceptId) => {
      inDegree[conceptId] = 0;
    });

    // Calculate in-degrees
    Object.entries(dependencyGraph).forEach(([conceptId, prereqs]) => {
      prereqs.forEach((prereq) => {
        if (inDegree[prereq] !== undefined) {
          inDegree[prereq] = (inDegree[prereq] || 0) + 1;
        }
      });
    });

    // Find all nodes with no prerequisites
    Object.keys(dependencyGraph).forEach((conceptId) => {
      if ((inDegree[conceptId] || 0) === 0) {
        queue.push(conceptId);
      }
    });

    // Process queue
    while (queue.length > 0) {
      const current = queue.shift()!;
      result.push(current);

      // Reduce in-degree of dependent concepts
      Object.entries(dependencyGraph).forEach(([conceptId, prereqs]) => {
        if (prereqs.includes(current)) {
          inDegree[conceptId] = (inDegree[conceptId] || 0) - 1;
          if (inDegree[conceptId] === 0) {
            queue.push(conceptId);
          }
        }
      });
    }

    return result;
  }

  /**
   * Get learning path for a student based on their mastery
   */
  async getLearningPath(
    studentId: string,
    masteryMap: Record<string, ConceptMastery>
  ): Promise<string[]> {
    if (!this.learningGraph) {
      await this.buildLearningGraph();
    }

    const graph = this.learningGraph!;
    const sortedConcepts = this.topologicalSort(graph.dependencyGraph);

    // Filter concepts based on prerequisites
    const unlockedConcepts: string[] = [];
    const lockedConcepts: string[] = [];

    for (const conceptId of sortedConcepts) {
      const concept = graph.conceptMap[conceptId];
      const mastery = masteryMap[conceptId];

      // Check if prerequisites are met
      const prerequisitesMet = concept.prerequisites.every((prereqId) => {
        const prereqMastery = masteryMap[prereqId];
        return prereqMastery && prereqMastery.masteryScore >= 85;
      });

      if (prerequisitesMet) {
        unlockedConcepts.push(conceptId);
      } else {
        lockedConcepts.push(conceptId);
      }
    }

    return unlockedConcepts;
  }

  /**
   * Get next concept for student
   */
  async getNextConcept(
    studentId: string,
    masteryMap: Record<string, ConceptMastery>
  ): Promise<string | null> {
    const learningPath = await this.getLearningPath(studentId, masteryMap);

    // Find first concept not yet mastered
    for (const conceptId of learningPath) {
      const mastery = masteryMap[conceptId];
      if (!mastery || mastery.masteryScore < 85) {
        return conceptId;
      }
    }

    return null;
  }

  /**
   * Check if concept prerequisites are met
   */
  async canAccessConcept(
    conceptId: string,
    masteryMap: Record<string, ConceptMastery>
  ): Promise<boolean> {
    if (!this.learningGraph) {
      await this.buildLearningGraph();
    }

    const concept = this.learningGraph!.conceptMap[conceptId];
    if (!concept) return false;

    return concept.prerequisites.every((prereqId) => {
      const prereqMastery = masteryMap[prereqId];
      return prereqMastery && prereqMastery.masteryScore >= 85;
    });
  }

  /**
   * Get concept with context for AI teaching
   */
  async getConceptForTeaching(
    conceptId: string,
    studentId: string
  ): Promise<{
    concept: Concept;
    prerequisitesStatus: Array<{ id: string; title: string; mastered: boolean }>;
    studentLevel: 'beginner' | 'intermediate' | 'advanced';
    learningObjective: string;
  }> {
    if (!this.learningGraph) {
      await this.buildLearningGraph();
    }

    const concept = this.learningGraph!.conceptMap[conceptId];
    if (!concept) {
      throw new Error(`Concept ${conceptId} not found`);
    }

    // Get mastery data
    const masteryResult = await this.db.query(
      `SELECT * FROM concept_mastery WHERE student_id = $1 AND concept_id = $2`,
      [studentId, conceptId]
    );
    const mastery = masteryResult.rows[0];

    // Determine student level
    let studentLevel: 'beginner' | 'intermediate' | 'advanced' = 'beginner';
    if (mastery) {
      if (mastery.mastery_score >= 70) {
        studentLevel = 'advanced';
      } else if (mastery.mastery_score >= 40) {
        studentLevel = 'intermediate';
      }
    }

    // Get prerequisites status
    const prerequisitesStatus = await Promise.all(
      concept.prerequisites.map(async (prereqId) => {
        const prereq = this.learningGraph!.conceptMap[prereqId];
        const prereqMasteryResult = await this.db.query(
          `SELECT mastery_score FROM concept_mastery WHERE student_id = $1 AND concept_id = $2`,
          [studentId, prereqId]
        );
        const prereqMastery = prereqMasteryResult.rows[0];
        return {
          id: prereqId,
          title: prereq?.title || 'Unknown',
          mastered: prereqMastery?.mastery_score >= 85 || false,
        };
      })
    );

    return {
      concept,
      prerequisitesStatus,
      studentLevel,
      learningObjective: concept.learningObjectives[0] || `Understand ${concept.title}`,
    };
  }
}

