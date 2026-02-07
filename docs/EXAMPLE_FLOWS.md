# Example Student Flows

This document provides example flows showing how students interact with the Teacher AI system.

## Flow 1: First-Time Student - Learning Photosynthesis

### Step 1: Registration and Dashboard
```
Student → Registers account
System → Creates learning state (XP: 0, Level: 1, Streak: 0)
Student → Views dashboard
System → Shows: "No concepts learned yet", "Start Learning" button
```

### Step 2: Starting First Lesson
```
Student → Clicks "Continue Learning"
System → Curriculum Engine identifies first concept: "What is Photosynthesis?"
System → AI Teaching Engine generates explanation:
  - Student Level: beginner
  - Prerequisites: None
  - Mode: explain
  
AI Response:
"Photosynthesis is how plants make their food! Think of it like a kitchen 
where plants cook their food. Just like you need ingredients to cook, 
plants need three things: sunlight (like the stove), water (like an 
ingredient), and carbon dioxide from air (another ingredient).

When plants have all three, they make glucose (sugar) which is their food. 
This happens in the green parts of plants, especially leaves. The green 
color comes from chlorophyll, which is like a special ingredient that 
catches sunlight.

Diagnostic Question: Can you tell me what three things plants need to 
make their food?"
```

### Step 3: Student Answers Diagnostic Question
```
Student → Answers: "Sunlight, water, and carbon dioxide"
System → AI responds: "Excellent! You understood it perfectly..."
System → Unlocks game for this concept
```

### Step 4: Playing Assessment Game
```
Student → Clicks "Play Game"
System → Assessment Engine generates 5 MCQ questions
  - Difficulty: 2 (medium-easy, first attempt)
  - Questions about photosynthesis basics

Student → Answers questions
System → Calculates mastery score: 85%
System → Awards XP: 85 points
System → Updates streak: 1 day
System → Learning Plan Updater: Unlocks next concept
```

### Step 5: Next Concept Unlocked
```
System → Next concept: "Chlorophyll and its Role"
System → Checks prerequisites: "What is Photosynthesis?" (mastered ✓)
System → AI explains new concept with context from previous
```

## Flow 2: Struggling Student - Multiple Wrong Answers

### Scenario
Student is learning "Human Digestive System" but struggling.

### Step 1: Initial Learning
```
Student → Learns concept
System → AI explains with examples
Student → Answers diagnostic question incorrectly
System → AI provides gentle correction
```

### Step 2: Game Assessment
```
Student → Plays game
System → Student gets 2/5 correct (40% mastery)
System → Assessment Engine detects:
  - Low mastery score
  - Error pattern: "very_short_answer"
  - Misconception: "Food digested only in stomach"

System → Learning Plan Updater:
  - Adds revision lesson
  - Reduces difficulty to 1 (easy)
  - Suggests reviewing prerequisites
```

### Step 3: Revision and Support
```
System → Suggests: "Let's review this concept again"
Student → Re-learns with simpler explanation
System → AI adapts explanation based on errors
Student → Plays easier game (difficulty 1)
System → Mastery improves to 65%
System → Continues with medium difficulty
```

## Flow 3: Advanced Student - Fast Progression

### Scenario
Student quickly masters concepts and progresses through curriculum.

### Flow
```
Student → Masters "Photosynthesis" (95% mastery, 1 attempt)
System → Unlocks "Chlorophyll" immediately
Student → Masters "Chlorophyll" (90% mastery)
System → Unlocks next concept
System → Awards bonus XP for fast learning
System → Unlocks "Speed Learner" badge
```

## Flow 4: Doubt Resolution

### Scenario
Student has a doubt while learning.

### Step 1: Asking Doubt
```
Student → Clicks "Ask Doubt"
Student → Types: "Why do plants need sunlight? Can't they use artificial light?"

System → Doubt Solver:
  - Categorizes: "why" question
  - Finds related concept: "What is Photosynthesis?"
  - Checks prerequisites: Met ✓
  - Checks accessibility: Yes ✓
```

### Step 2: AI Response
```
AI Response:
"Great question! Plants need sunlight because it provides energy for 
photosynthesis. Think of sunlight like electricity for a machine - 
without it, the machine can't work.

Yes, plants can use artificial light too! That's why plants grow in 
greenhouses with special lights. But natural sunlight is best because 
it has all the colors plants need.

The key point is: plants need LIGHT energy (natural or artificial) to 
make food. Without light, photosynthesis can't happen.

Can you think of what happens to plants in a dark room?"
```

### Step 3: Follow-up
```
System → Links doubt to learning plan
System → Suggests: "Review Photosynthesis concept"
System → Updates doubt history
```

## Flow 5: Revision Trigger (Forgetting Curve)

### Scenario
Student learned a concept 10 days ago but hasn't revised.

### Flow
```
System → Knowledge Tracker detects:
  - Concept: "Photosynthesis"
  - Last revised: 10 days ago
  - Mastery: 80% (above threshold but old)

System → Learning Plan Updater:
  - Triggers revision
  - Adds to learning queue
  - Uses "revise" mode

Student → Dashboard shows: "Time to revise: Photosynthesis"
Student → Clicks revision
System → AI uses spaced repetition:
  - Summarizes key points
  - Asks retention question
  - Connects to new concepts learned
```

## Flow 6: Prerequisite Blocking

### Scenario
Student tries to access advanced concept without prerequisites.

### Flow
```
Student → Tries to access "Advanced Photosynthesis"
System → Curriculum Engine checks prerequisites:
  - "What is Photosynthesis?" - Mastered ✓
  - "Chlorophyll and its Role" - Not mastered ✗

System → Blocks access
System → Shows message:
  "You need to master 'Chlorophyll and its Role' first. 
   Your current mastery: 60% (need 85%)"

Student → Redirected to prerequisite concept
Student → Completes prerequisite
System → Unlocks advanced concept
```

## Flow 7: Gamification Rewards

### Scenario
Student completes multiple concepts and earns rewards.

### Flow
```
Student → Completes 5 concepts
System → Awards:
  - XP: 500 points
  - Level up: Level 1 → Level 2
  - Badge: "First Steps" (5 concepts)
  - Streak: 3 days

Student → Dashboard shows:
  - Level 2 badge
  - "3 Day Streak" flame icon
  - Progress bar: 5/20 concepts
  - XP: 500/1000 to next level

Student → Motivated to continue
```

## Flow 8: Adaptive Difficulty

### Scenario
Student's performance changes over time.

### Flow
```
Initial State:
- Student Level: beginner
- Game Difficulty: 2 (medium-easy)

After 3 Games:
- Mastery improves: 85% average
- System → Increases difficulty to 3 (medium)

After 5 Games:
- Mastery: 95% average
- System → Increases difficulty to 4 (hard)
- System → Adds time pressure
- System → More complex questions

If Mastery Drops:
- Mastery: 50% (struggling)
- System → Reduces difficulty to 1 (easy)
- System → Provides more hints
- System → Suggests revision
```

## Key Takeaways

1. **Sequential Learning**: Concepts unlock only after prerequisites are met
2. **Adaptive Teaching**: AI adjusts based on student level and performance
3. **Assessment-Driven**: Game results directly influence learning plan
4. **Supportive Environment**: System helps struggling students, not just tests them
5. **Gamification**: Rewards motivate continued learning
6. **Revision System**: Forgetting curve triggers timely revisions
7. **Doubt Resolution**: Context-aware answers that guide learning

These flows demonstrate the system's core philosophy: **learning is sequential, mastery-focused, and adaptive to each student's needs**.

