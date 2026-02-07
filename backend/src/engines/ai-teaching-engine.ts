import { GoogleGenerativeAI } from '@google/generative-ai';
import { Concept, StudentLevel } from '../../../shared/types/index';

/**
 * AI Teaching Engine using Gemini API
 * 
 * Provides adaptive, pedagogically sound teaching for Class 7 students
 */
export class AITeachingEngine {
  private genAI: GoogleGenerativeAI;
  private model: any;

  constructor() {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY is not set in environment variables');
    }
    this.genAI = new GoogleGenerativeAI(apiKey);
    this.model = this.genAI.getGenerativeModel({ model: 'gemini-pro' });
  }

  /**
   * Generate teaching prompt based on context
   */
  private buildTeachingPrompt(
    concept: Concept,
    studentLevel: StudentLevel,
    prerequisitesStatus: Array<{ id: string; title: string; mastered: boolean }>,
    misconceptions: string[],
    mode: 'explain' | 'ask' | 'correct' | 'reinforce' | 'revise',
    previousContext?: string
  ): string {
    const basePrompt = `You are an expert Class 7 Science teacher teaching NCERT curriculum. Your role is to help a Class 7 student (age 12-13) understand science concepts clearly.

CRITICAL RULES:
1. Use simple English with optional Hinglish for clarity
2. Use grade-appropriate vocabulary (Class 7 level only)
3. Never skip steps - explain step-by-step
4. Use analogies from daily life that Indian students can relate to
5. Be encouraging and supportive, never pressurizing
6. Strictly NCERT-aligned content only
7. No content beyond Class 7 level
8. No hallucinated facts

Current Teaching Mode: ${mode}
Student Level: ${studentLevel}
Concept: ${concept.title}

Concept Definition: ${concept.definition}

Learning Objectives:
${concept.learningObjectives.map((obj, i) => `${i + 1}. ${obj}`).join('\n')}

Examples to use:
${concept.examples.map((ex, i) => `${i + 1}. ${ex}`).join('\n')}

Prerequisites Status:
${prerequisitesStatus.map((p) => `- ${p.title}: ${p.mastered ? 'Mastered ✓' : 'Not yet mastered'}`).join('\n')}

${misconceptions.length > 0 ? `Detected Misconceptions:\n${misconceptions.map((m) => `- ${m}`).join('\n')}\n` : ''}

${previousContext ? `Previous Context:\n${previousContext}\n` : ''}

Teaching Instructions:
`;

    switch (mode) {
      case 'explain':
        return basePrompt + `
1. Explain the concept step-by-step in simple language
2. Use 1-2 relatable analogies from daily life
3. Connect to prerequisites if any
4. Address misconceptions if present
5. End with 1 diagnostic question to check understanding
6. Keep explanation concise (3-4 paragraphs max)
7. Use examples from the concept's example list`;

      case 'ask':
        return basePrompt + `
1. Ask a thoughtful question to assess understanding
2. The question should be diagnostic, not evaluative
3. Guide the student to think, don't just test
4. After student responds, provide gentle feedback`;

      case 'correct':
        return basePrompt + `
1. The student gave an incorrect answer
2. Don't say "wrong" or "incorrect" directly
3. Acknowledge their attempt positively
4. Gently guide them to the correct understanding
5. Explain why the correct answer is right
6. Use an analogy if helpful`;

      case 'reinforce':
        return basePrompt + `
1. The student understood correctly
2. Reinforce the learning with a new example
3. Connect to broader context
4. Encourage them to think about applications`;

      case 'revise':
        return basePrompt + `
1. This is a revision session
2. Summarize key points briefly
3. Use spaced repetition technique
4. Ask a question to check retention
5. Connect to related concepts`;

      default:
        return basePrompt + 'Explain the concept clearly.';
    }
  }

  /**
   * Generate teaching explanation
   */
  async explainConcept(
    concept: Concept,
    studentLevel: StudentLevel,
    prerequisitesStatus: Array<{ id: string; title: string; mastered: boolean }>,
    misconceptions: string[] = [],
    previousContext?: string
  ): Promise<{ explanation: string; diagnosticQuestion: string }> {
    const prompt = this.buildTeachingPrompt(
      concept,
      studentLevel,
      prerequisitesStatus,
      misconceptions,
      'explain',
      previousContext
    );

    try {
      const result = await this.model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();

      // Parse response to extract explanation and diagnostic question
      const parts = text.split(/Diagnostic Question:|Question:|Q:/i);
      const explanation = parts[0].trim();
      const diagnosticQuestion = parts[1]?.trim() || 'Can you explain this concept in your own words?';

      return {
        explanation,
        diagnosticQuestion,
      };
    } catch (error) {
      console.error('Error generating AI explanation:', error);
      throw new Error('Failed to generate AI explanation');
    }
  }

  /**
   * Generate response to student answer
   */
  async respondToAnswer(
    concept: Concept,
    studentLevel: StudentLevel,
    studentAnswer: string,
    isCorrect: boolean,
    misconceptions: string[] = []
  ): Promise<{ response: string; nextAction: 'continue' | 're-explain' | 'reinforce' }> {
    const mode = isCorrect ? 'reinforce' : 'correct';
    const prompt = this.buildTeachingPrompt(
      concept,
      studentLevel,
      [],
      misconceptions,
      mode
    ) + `\n\nStudent's Answer: ${studentAnswer}\nIs Correct: ${isCorrect}`;

    try {
      const result = await this.model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();

      // Determine next action based on response
      let nextAction: 'continue' | 're-explain' | 'reinforce' = 'continue';
      if (isCorrect) {
        nextAction = 'reinforce';
      } else if (text.toLowerCase().includes('explain') || text.toLowerCase().includes('understand')) {
        nextAction = 're-explain';
      }

      return {
        response: text,
        nextAction,
      };
    } catch (error) {
      console.error('Error generating AI response:', error);
      throw new Error('Failed to generate AI response');
    }
  }

  /**
   * Generate checkpoint question
   */
  async generateCheckpointQuestion(
    concept: Concept,
    studentLevel: StudentLevel
  ): Promise<string> {
    const prompt = `You are a Class 7 Science teacher. Generate ONE diagnostic question to check if the student understands: "${concept.title}"

Question Requirements:
- Age-appropriate for Class 7
- Diagnostic (checks understanding, not memorization)
- Simple language
- Can be answered in 1-2 sentences
- Not a yes/no question

Generate only the question, nothing else.`;

    try {
      const result = await this.model.generateContent(prompt);
      const response = await result.response;
      return response.text().trim();
    } catch (error) {
      console.error('Error generating checkpoint question:', error);
      return 'Can you explain this concept in your own words?';
    }
  }

  /**
   * Adapt explanation based on student response
   */
  async adaptExplanation(
    concept: Concept,
    studentLevel: StudentLevel,
    studentResponse: string,
    currentExplanation: string
  ): Promise<string> {
    const prompt = `You are a Class 7 Science teacher. A student responded to your explanation with: "${studentResponse}"

Original Explanation:
${currentExplanation}

Analyze the student's response and provide an adapted explanation that:
1. Addresses any confusion shown
2. Uses simpler language if needed
3. Adds more examples if understanding is weak
4. Builds on their response positively

Keep it concise (2-3 paragraphs).`;

    try {
      const result = await this.model.generateContent(prompt);
      const response = await result.response;
      return response.text().trim();
    } catch (error) {
      console.error('Error adapting explanation:', error);
      return currentExplanation; // Fallback to original
    }
  }
}

