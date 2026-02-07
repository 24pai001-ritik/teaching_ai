/**
 * Seed script for initial NCERT Class 7 Science curriculum data
 * Run this after setting up the database
 */

import { Database } from '../database/db';
import dotenv from 'dotenv';

dotenv.config();

const db = Database.getInstance();

// Sample NCERT Class 7 Science chapters and concepts
const chapters = [
  {
    number: 1,
    title: 'Nutrition in Plants',
    description: 'Understanding how plants make their food',
    topics: [
      {
        title: 'Photosynthesis',
        concepts: [
          {
            title: 'What is Photosynthesis?',
            definition: 'Photosynthesis is the process by which plants make their food using sunlight, water, and carbon dioxide.',
            examples: [
              'Green leaves make food during the day',
              'Plants need sunlight to make food',
            ],
            commonMisconceptions: [
              'Plants eat soil',
              'Plants make food only at night',
            ],
            difficulty: 'easy',
            estimatedTime: 10,
            learningObjectives: [
              'Understand the basic process of photosynthesis',
              'Identify the requirements for photosynthesis',
            ],
            prerequisites: [],
          },
          {
            title: 'Chlorophyll and its Role',
            definition: 'Chlorophyll is the green pigment in leaves that captures sunlight for photosynthesis.',
            examples: [
              'Green leaves have chlorophyll',
              'Chlorophyll gives leaves their green color',
            ],
            commonMisconceptions: [
              'All parts of plants have chlorophyll',
              'Chlorophyll is food for plants',
            ],
            difficulty: 'medium',
            estimatedTime: 8,
            learningObjectives: [
              'Understand what chlorophyll is',
              'Explain the role of chlorophyll in photosynthesis',
            ],
            prerequisites: ['What is Photosynthesis?'],
          },
        ],
      },
    ],
  },
  {
    number: 2,
    title: 'Nutrition in Animals',
    description: 'How animals obtain and digest food',
    topics: [
      {
        title: 'Digestive System',
        concepts: [
          {
            title: 'Human Digestive System',
            definition: 'The human digestive system breaks down food into nutrients that the body can use.',
            examples: [
              'Food travels through mouth, stomach, and intestines',
              'Digestion starts in the mouth',
            ],
            commonMisconceptions: [
              'Food is digested only in the stomach',
              'All food is digested the same way',
            ],
            difficulty: 'medium',
            estimatedTime: 12,
            learningObjectives: [
              'Identify the main parts of the digestive system',
              'Understand the process of digestion',
            ],
            prerequisites: [],
          },
        ],
      },
    ],
  },
];

async function seedData() {
  try {
    console.log('Starting data seeding...');

    // Clear existing data (optional - be careful in production!)
    // await db.query('TRUNCATE TABLE concepts, topics, chapters CASCADE');

    for (const chapterData of chapters) {
      // Insert chapter
      const chapterResult = await db.query(
        `INSERT INTO chapters (number, title, description, order_index)
         VALUES ($1, $2, $3, $4)
         RETURNING id`,
        [chapterData.number, chapterData.title, chapterData.description, chapterData.number]
      );
      const chapterId = chapterResult.rows[0].id;

      for (let topicIdx = 0; topicIdx < chapterData.topics.length; topicIdx++) {
        const topicData = chapterData.topics[topicIdx];

        // Insert topic
        const topicResult = await db.query(
          `INSERT INTO topics (chapter_id, title, order_index)
           VALUES ($1, $2, $3)
           RETURNING id`,
          [chapterId, topicData.title, topicIdx + 1]
        );
        const topicId = topicResult.rows[0].id;

        for (let conceptIdx = 0; conceptIdx < topicData.concepts.length; conceptIdx++) {
          const conceptData = topicData.concepts[conceptIdx];

          // Insert concept
          const conceptResult = await db.query(
            `INSERT INTO concepts (
              topic_id, chapter_id, title, definition, examples, 
              common_misconceptions, difficulty, estimated_time, learning_objectives, order_index
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
            RETURNING id`,
            [
              topicId,
              chapterId,
              conceptData.title,
              conceptData.definition,
              JSON.stringify(conceptData.examples),
              JSON.stringify(conceptData.commonMisconceptions),
              conceptData.difficulty,
              conceptData.estimatedTime,
              JSON.stringify(conceptData.learningObjectives),
              conceptIdx + 1,
            ]
          );
          const conceptId = conceptResult.rows[0].id;

          // Insert prerequisites (simplified - using concept titles)
          // In production, you'd map titles to IDs properly
          if (conceptData.prerequisites.length > 0) {
            // This is a simplified version - in production, you'd need to look up concept IDs by title
            console.log(`Note: Prerequisites for ${conceptData.title} need to be set manually`);
          }
        }
      }
    }

    // Insert sample game questions
    const conceptsResult = await db.query('SELECT id, title FROM concepts LIMIT 1');
    if (conceptsResult.rows.length > 0) {
      const sampleConceptId = conceptsResult.rows[0].id;

      const sampleQuestions = [
        {
          conceptId: sampleConceptId,
          type: 'mcq',
          question: 'What do plants need to make food?',
          options: ['Sunlight, water, and carbon dioxide', 'Soil and water only', 'Only sunlight', 'Water and air'],
          correctAnswer: 'Sunlight, water, and carbon dioxide',
          explanation: 'Plants need sunlight, water, and carbon dioxide to perform photosynthesis and make food.',
          difficulty: 2,
          timeLimit: 30,
        },
        {
          conceptId: sampleConceptId,
          type: 'mcq',
          question: 'What is the green pigment in leaves called?',
          options: ['Chlorophyll', 'Glucose', 'Oxygen', 'Carbon dioxide'],
          correctAnswer: 'Chlorophyll',
          explanation: 'Chlorophyll is the green pigment that captures sunlight for photosynthesis.',
          difficulty: 2,
          timeLimit: 30,
        },
      ];

      for (const question of sampleQuestions) {
        await db.query(
          `INSERT INTO game_questions (
            concept_id, type, question, options, correct_answer, explanation, difficulty, time_limit
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [
            question.conceptId,
            question.type,
            question.question,
            JSON.stringify(question.options),
            JSON.stringify(question.correctAnswer),
            question.explanation,
            question.difficulty,
            question.timeLimit,
          ]
        );
      }
    }

    console.log('Data seeding completed successfully!');
  } catch (error) {
    console.error('Error seeding data:', error);
    throw error;
  }
}

// Run if called directly
if (require.main === module) {
  seedData()
    .then(() => {
      console.log('Seeding complete');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Seeding failed:', error);
      process.exit(1);
    });
}

export { seedData };

