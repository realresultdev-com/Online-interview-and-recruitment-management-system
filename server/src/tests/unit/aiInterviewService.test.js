const {
  generateInterviewQuestions,
  evaluateSession,
} = require('../../services/aiInterviewService');

describe('aiInterviewService', () => {
  test('generates tailored questions for role and topic', async () => {
    const questions = await generateInterviewQuestions({
      roleTitle: 'Frontend React Engineer',
      topic: 'React, JavaScript',
      difficulty: 'medium',
      questionCount: 5,
    });

    expect(questions).toHaveLength(5);
    expect(questions[0]).toHaveProperty('question');
    expect(Array.isArray(questions[0].expectedKeywords)).toBe(true);
  });

  test('scores strong technical answers significantly higher than weak/empty answers', async () => {
    const questions = [
      {
        id: 'q1',
        topic: 'React',
        category: 'technical',
        question: 'Explain state vs props in React.',
        expectedKeywords: ['state', 'props', 'mutable', 'immutable', 'parent', 're-render'],
        sampleAnswer: 'Props are immutable inputs from parent; state is mutable local data.',
      },
    ];

    const strongEval = await evaluateSession({
      questions,
      answersMap: {
        q1: 'In React, props are immutable values passed from parent to child, whereas state is mutable data owned by the component because it triggers a re-render when updated. For example, we lift state to avoid synchronization edge case bugs.',
      },
      roleTitle: 'Frontend Engineer',
      mode: 'mock',
    });

    const weakEval = await evaluateSession({
      questions,
      answersMap: { q1: 'not sure' },
      roleTitle: 'Frontend Engineer',
      mode: 'mock',
    });

    expect(strongEval.overallScore).toBeGreaterThan(70);
    expect(weakEval.overallScore).toBeLessThan(20);
    expect(strongEval.evaluatedAnswers[0].matchedConcepts).toContain('state');
  });
});
