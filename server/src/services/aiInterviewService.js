const env = require('../config/env');
const logger = require('../config/logger');

/**
 * Curated role & topic question bank with expected concepts and sample ideal answers
 * used when external LLM keys are omitted or as fallback.
 */
const QUESTION_LIBRARY = [
  {
    id: 'q-react-state',
    topic: 'React',
    category: 'technical',
    difficulty: 'easy',
    question: 'Explain the difference between state and props in React, and when you would lift state up.',
    expectedKeywords: ['state', 'props', 'mutable', 'immutable', 'parent', 'child', 're-render', 'lift'],
    sampleAnswer:
      'Props are read-only inputs passed from a parent component, while state is local, mutable data managed inside a component. We lift state up to the closest common ancestor when multiple sibling components need to share or synchronize the same data.',
  },
  {
    id: 'q-react-perf',
    topic: 'React',
    category: 'technical',
    difficulty: 'medium',
    question: 'How do useEffect dependencies work, and how would you prevent unnecessary re-renders in a large React list?',
    expectedKeywords: ['useeffect', 'dependency', 'cleanup', 'memo', 'usememo', 'usecallback', 'key', 'virtualization'],
    sampleAnswer:
      'The dependency array tells React when to re-run the effect; an empty array runs once on mount and a returned function cleans up listeners. To optimize large lists, use stable key props, React.memo, useCallback/useMemo, and list virtualization.',
  },
  {
    id: 'q-node-eventloop',
    topic: 'Node.js',
    category: 'technical',
    difficulty: 'medium',
    question: 'How does the Node.js event loop handle asynchronous I/O, and what happens if CPU-heavy work runs on the main thread?',
    expectedKeywords: ['event loop', 'non-blocking', 'single-threaded', 'async', 'promise', 'block', 'worker', 'libuv'],
    sampleAnswer:
      'Node.js offloads I/O operations to libuv/OS kernel and processes callbacks via event loop phases on a single main thread. CPU-heavy synchronous code blocks the event loop, starving other requests, so heavy work should move to worker threads or background queues.',
  },
  {
    id: 'q-rest-auth',
    topic: 'Backend',
    category: 'technical',
    difficulty: 'medium',
    question: 'How would you design secure authentication using JWT access and refresh tokens in a REST API?',
    expectedKeywords: ['jwt', 'access token', 'refresh token', 'expiry', 'hash', 'bcrypt', 'http', 'revoke', 'rotate'],
    sampleAnswer:
      'Hash passwords with bcrypt, issue short-lived signed JWT access tokens and long-lived refresh tokens stored hashed in the database. Rotate refresh tokens on each use, revoke them on logout, and enforce role-based authorization middleware on protected routes.',
  },
  {
    id: 'q-sql-index',
    topic: 'Database',
    category: 'technical',
    difficulty: 'medium',
    question: 'What are database indexes, when do they speed up queries, and what trade-offs do they introduce?',
    expectedKeywords: ['index', 'b-tree', 'select', 'where', 'join', 'insert', 'update', 'write', 'storage'],
    sampleAnswer:
      'Indexes (commonly B-Tree) speed up SELECT, WHERE, and JOIN lookups by avoiding full table scans. The trade-off is extra disk/memory usage and slightly slower INSERT, UPDATE, and DELETE operations because indexes must also be updated.',
  },
  {
    id: 'q-dsa-twosum',
    topic: 'Data Structures',
    category: 'technical',
    difficulty: 'easy',
    question: 'Given an unsorted integer array and a target sum, how can you find two numbers adding up to the target in O(n) time?',
    expectedKeywords: ['hash', 'map', 'set', 'complement', 'o(n)', 'time', 'space', 'lookup'],
    sampleAnswer:
      'Iterate once through the array using a hash map storing value-to-index pairs. For each element x, check if (target - x) exists in the map in O(1) average time, yielding O(n) time and O(n) space complexity.',
  },
  {
    id: 'q-python-gil',
    topic: 'Python',
    category: 'technical',
    difficulty: 'medium',
    question: 'Explain Python list vs tuple vs dictionary, and how you handle I/O-bound concurrency in Python.',
    expectedKeywords: ['mutable', 'immutable', 'hash', 'o(1)', 'async', 'asyncio', 'thread', 'gil'],
    sampleAnswer:
      'Lists are mutable sequences, tuples are immutable sequences, and dictionaries map hashable keys to values with O(1) average lookup. For I/O-bound concurrency, asyncio or threading works well even with the GIL because I/O releases the lock.',
  },
  {
    id: 'q-java-oop',
    topic: 'Java',
    category: 'technical',
    difficulty: 'medium',
    question: 'What is the difference between an interface and an abstract class in Java, and how does Spring Boot handle dependency injection?',
    expectedKeywords: ['interface', 'abstract', 'constructor', 'multiple', 'spring', 'bean', 'injection', 'autowired'],
    sampleAnswer:
      'Interfaces define contracts (supporting multiple inheritance) without instance state, while abstract classes can hold constructors and shared fields. Spring Boot uses an IoC container to manage beans and injects dependencies via constructor injection.',
  },
  {
    id: 'q-sys-scalability',
    topic: 'System Design',
    category: 'technical',
    difficulty: 'hard',
    question: 'If an API endpoint suddenly receives 10x traffic and database CPU hits 95%, what steps would you take to diagnose and scale it?',
    expectedKeywords: ['cache', 'redis', 'index', 'read replica', 'rate limit', 'pagination', 'pool', 'monitor', 'query'],
    sampleAnswer:
      'Inspect slow query logs and missing indexes first, introduce Redis caching for hot reads, add connection pooling and pagination, enforce rate limiting, and scale horizontally with read replicas and a load balancer.',
  },
  {
    id: 'q-beh-challenge',
    topic: 'Behavioral',
    category: 'behavioral',
    difficulty: 'easy',
    question: 'Tell me about a challenging bug or project deadline you faced. What actions did you take and what was the outcome?',
    expectedKeywords: ['situation', 'problem', 'debug', 'log', 'test', 'team', 'fix', 'result', 'learned'],
    sampleAnswer:
      'Using the STAR method: describe the context and impact, explain how you reproduced and isolated the root cause using logs/tests, walk through the fix you implemented with your team, and share the measurable result and lesson learned.',
  },
  {
    id: 'q-beh-conflict',
    topic: 'Behavioral',
    category: 'behavioral',
    difficulty: 'medium',
    question: 'Describe a time you disagreed with a teammate on a technical approach. How did you resolve it?',
    expectedKeywords: ['listen', 'trade-off', 'data', 'benchmark', 'prototype', 'compromise', 'team', 'outcome'],
    sampleAnswer:
      'I listened to understand their constraints, compared both approaches objectively using trade-offs or a quick prototype/benchmark, aligned around user and maintainability goals, and documented our decision.',
  },
];

const REASONING_CONNECTORS = [
  'because',
  'therefore',
  'since',
  'for example',
  'for instance',
  'trade-off',
  'however',
  'first',
  'second',
  'whereas',
  'so that',
  'in order to',
  'complexity',
  'result',
  'outcome',
];

const DEPTH_CUES = [
  'edge case',
  'error',
  'exception',
  'null',
  'scale',
  'latency',
  'throughput',
  'cache',
  'test',
  'security',
  'o(n)',
  'o(1)',
  'o(log n)',
  'performance',
  'monitoring',
  'metric',
  '%',
  'ms',
];

function normalizeText(text = '') {
  return String(text)
    .toLowerCase()
    .replace(/\bjs\b/g, 'javascript')
    .replace(/\bdb\b/g, 'database')
    .replace(/\brestful\b/g, 'rest')
    .replace(/\basynchronous\b/g, 'async');
}

function selectCuratedQuestions({ roleTitle = '', topic = '', difficulty = 'medium', skills = [], questionCount = 5 }) {
  const searchTerms = [
    ...String(roleTitle).toLowerCase().split(/\W+/),
    ...String(topic).toLowerCase().split(/\W+/),
    ...skills.map((s) => String(s).toLowerCase()),
  ].filter((w) => w.length > 1);

  const scored = QUESTION_LIBRARY.map((q) => {
    let relevance = 0;
    const hay = `${q.topic} ${q.question} ${q.expectedKeywords.join(' ')}`.toLowerCase();
    for (const term of searchTerms) {
      if (hay.includes(term)) relevance += 3;
    }
    if (q.difficulty === difficulty) relevance += 2;
    if (q.category === 'behavioral') relevance += 1;
    return { q, relevance };
  });

  scored.sort((a, b) => b.relevance - a.relevance);

  // Ensure at least 1 behavioral question and top technical matches
  const technicals = scored.filter((s) => s.q.category !== 'behavioral').map((s) => s.q);
  const behaviorals = scored.filter((s) => s.q.category === 'behavioral').map((s) => s.q);

  const selected = [];
  const techQuota = Math.max(1, questionCount - 1);
  selected.push(...technicals.slice(0, techQuota));
  if (behaviorals.length > 0 && selected.length < questionCount) {
    selected.push(behaviorals[0]);
  }
  for (const item of scored.map((s) => s.q)) {
    if (selected.length >= questionCount) break;
    if (!selected.find((s) => s.id === item.id)) {
      selected.push(item);
    }
  }

  return selected.slice(0, questionCount).map((q, idx) => ({
    id: `${q.id}-${idx + 1}`,
    topic: q.topic,
    category: q.category,
    difficulty: q.difficulty,
    question: q.question,
    expectedKeywords: q.expectedKeywords,
    sampleAnswer: q.sampleAnswer,
  }));
}

async function callGeminiJson(prompt) {
  if (!env.ai.geminiApiKey) return null;
  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(
      env.ai.geminiApiKey
    )}`;
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json' },
      }),
    });
    if (!response.ok) return null;
    const json = await response.json();
    const raw = json?.candidates?.[0]?.content?.parts?.[0]?.text;
    return raw ? JSON.parse(raw) : null;
  } catch (err) {
    logger.warn('Gemini API fallback triggered', { error: err.message });
    return null;
  }
}

async function callOpenAiJson(prompt) {
  if (!env.ai.openaiApiKey) return null;
  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${env.ai.openaiApiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: 'You are a technical interviewer returning strict JSON only.' },
          { role: 'user', content: prompt },
        ],
      }),
    });
    if (!response.ok) return null;
    const json = await response.json();
    const raw = json?.choices?.[0]?.message?.content;
    return raw ? JSON.parse(raw) : null;
  } catch (err) {
    logger.warn('OpenAI API fallback triggered', { error: err.message });
    return null;
  }
}

async function generateInterviewQuestions({
  roleTitle = 'Software Engineer',
  topic = '',
  difficulty = 'medium',
  skills = [],
  questionCount = 5,
}) {
  if (env.ai.geminiApiKey || env.ai.openaiApiKey) {
    const prompt = `Generate ${questionCount} interview questions (4 technical, 1 behavioral) for role "${roleTitle}" (topic focus: "${
      topic || roleTitle
    }", difficulty: "${difficulty}", skills: ${skills.join(', ') || 'general'}).
Return JSON object: {"questions": [{"id": "q1", "topic": "...", "category": "technical|behavioral", "difficulty": "${difficulty}", "question": "...", "expectedKeywords": ["k1","k2","k3","k4","k5"], "sampleAnswer": "..."}]}`;

    const llmRes = (await callGeminiJson(prompt)) || (await callOpenAiJson(prompt));
    if (Array.isArray(llmRes?.questions) && llmRes.questions.length > 0) {
      return llmRes.questions.slice(0, questionCount);
    }
  }

  return selectCuratedQuestions({ roleTitle, topic, difficulty, skills, questionCount });
}

function evaluateAnswerDeterministically(questionObj, answerText = '') {
  const normalized = normalizeText(answerText);
  const words = normalized.split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const uniqueWordRatio = wordCount > 0 ? new Set(words).size / wordCount : 0;

  if (wordCount < 3) {
    return {
      questionId: questionObj.id,
      question: questionObj.question,
      answerText: answerText || '',
      perQuestionScore: 0,
      technicalScore: 0,
      communicationScore: 0,
      confidenceScore: 0,
      matchedConcepts: [],
      missedConcepts: questionObj.expectedKeywords || [],
      feedback: 'No substantive answer provided. Aim for 2-4 clear sentences covering core concepts and an example.',
      sampleAnswer: questionObj.sampleAnswer,
    };
  }

  // 1. Technical Concept Coverage (0-100)
  const expected = questionObj.expectedKeywords || [];
  const matchedConcepts = [];
  const missedConcepts = [];
  for (const kw of expected) {
    if (normalized.includes(kw.toLowerCase())) {
      matchedConcepts.push(kw);
    } else {
      missedConcepts.push(kw);
    }
  }
  const keywordRatio = expected.length > 0 ? matchedConcepts.length / expected.length : 0.6;
  // Smooth curve so hitting >=60% of keywords yields strong technical score
  const technicalScore = Math.min(100, Math.round(Math.min(1, keywordRatio / 0.65) * 100));

  // 2. Communication & Structure (0-100)
  const connectorHits = REASONING_CONNECTORS.filter((c) => normalized.includes(c)).length;
  const lengthScore =
    wordCount >= 35 ? 65 : wordCount >= 20 ? 52 : wordCount >= 10 ? 36 : 20;
  const diversityPenalty = uniqueWordRatio < 0.45 ? -20 : 0;
  const communicationScore = Math.max(
    10,
    Math.min(100, lengthScore + Math.min(35, connectorHits * 12) + diversityPenalty)
  );

  // 3. Depth & Confidence Evidence (0-100)
  const depthHits = DEPTH_CUES.filter((c) => normalized.includes(c)).length;
  const baseDepth = wordCount >= 25 ? 45 : 25;
  const confidenceScore = Math.min(100, baseDepth + Math.min(45, depthHits * 15) + (matchedConcepts.length >= 2 ? 10 : 0));

  const perQuestionScore = Math.round(
    technicalScore * 0.55 + communicationScore * 0.25 + confidenceScore * 0.2
  );

  const feedbackParts = [];
  if (matchedConcepts.length > 0) {
    feedbackParts.push(`Covered key concepts: ${matchedConcepts.join(', ')}.`);
  }
  if (missedConcepts.length > 0) {
    feedbackParts.push(`Consider also mentioning: ${missedConcepts.slice(0, 3).join(', ')}.`);
  }
  if (wordCount < 18) {
    feedbackParts.push('Add more concrete explanation or an example to strengthen clarity.');
  }

  return {
    questionId: questionObj.id,
    question: questionObj.question,
    answerText,
    perQuestionScore,
    technicalScore,
    communicationScore,
    confidenceScore,
    matchedConcepts,
    missedConcepts,
    feedback: feedbackParts.join(' '),
    sampleAnswer: questionObj.sampleAnswer,
  };
}

async function evaluateSession({ questions = [], answersMap = {}, roleTitle = '', mode = 'mock' }) {
  if (env.ai.geminiApiKey || env.ai.openaiApiKey) {
    const qaPairs = questions.map((q) => ({
      id: q.id,
      question: q.question,
      expectedKeywords: q.expectedKeywords,
      answerText: answersMap[q.id] || '',
    }));

    const prompt = `Evaluate this ${mode} interview for "${roleTitle}".
Q&A JSON: ${JSON.stringify(qaPairs)}
Return strict JSON:
{
  "overallScore": 0-100,
  "technicalScore": 0-100,
  "communicationScore": 0-100,
  "confidenceScore": 0-100,
  "strengths": ["..."],
  "improvements": ["..."],
  "summary": "2 sentence HR/student summary",
  "perQuestion": [{"questionId": "...", "perQuestionScore": 0-100, "feedback": "...", "matchedConcepts": ["..."], "missedConcepts": ["..."]}]
}`;

    const llmEval = (await callGeminiJson(prompt)) || (await callOpenAiJson(prompt));
    if (llmEval && typeof llmEval.overallScore === 'number') {
      const mergedAnswers = questions.map((q) => {
        const aiItem = (llmEval.perQuestion || []).find((p) => p.questionId === q.id) || {};
        return {
          questionId: q.id,
          question: q.question,
          answerText: answersMap[q.id] || '',
          perQuestionScore: aiItem.perQuestionScore ?? llmEval.overallScore,
          matchedConcepts: aiItem.matchedConcepts || [],
          missedConcepts: aiItem.missedConcepts || [],
          feedback: aiItem.feedback || '',
          sampleAnswer: q.sampleAnswer,
        };
      });

      return {
        overallScore: Math.round(llmEval.overallScore * 100) / 100,
        technicalScore: Math.round((llmEval.technicalScore ?? llmEval.overallScore) * 100) / 100,
        communicationScore: Math.round((llmEval.communicationScore ?? llmEval.overallScore) * 100) / 100,
        confidenceScore: Math.round((llmEval.confidenceScore ?? llmEval.overallScore) * 100) / 100,
        evaluatedAnswers: mergedAnswers,
        strengths: llmEval.strengths || [],
        improvements: llmEval.improvements || [],
        summary: llmEval.summary || '',
        engine: env.ai.geminiApiKey ? 'gemini-llm' : 'openai-llm',
      };
    }
  }

  // Deterministic NLP & Rubric Engine
  const evaluatedAnswers = questions.map((q) =>
    evaluateAnswerDeterministically(q, answersMap[q.id] || '')
  );

  const count = evaluatedAnswers.length || 1;
  const technicalScore =
    Math.round((evaluatedAnswers.reduce((s, a) => s + a.technicalScore, 0) / count) * 100) / 100;
  const communicationScore =
    Math.round((evaluatedAnswers.reduce((s, a) => s + a.communicationScore, 0) / count) * 100) / 100;
  const confidenceScore =
    Math.round((evaluatedAnswers.reduce((s, a) => s + a.confidenceScore, 0) / count) * 100) / 100;
  const overallScore =
    Math.round((evaluatedAnswers.reduce((s, a) => s + a.perQuestionScore, 0) / count) * 100) / 100;

  const strengths = [];
  const improvements = [];

  if (technicalScore >= 70) strengths.push('Strong grasp of core technical concepts and terminology.');
  else improvements.push('Review core technical fundamentals and include specific mechanism names.');

  if (communicationScore >= 70) strengths.push('Clear, structured explanations with logical reasoning.');
  else improvements.push('Structure responses with clear cause-and-effect ("because", "for example").');

  if (confidenceScore >= 70) strengths.push('Good attention to edge cases, scale, and practical examples.');
  else improvements.push('Mention real project outcomes, edge cases, or performance trade-offs.');

  const allMissed = Array.from(
    new Set(evaluatedAnswers.flatMap((a) => a.missedConcepts || []))
  ).slice(0, 5);
  if (allMissed.length > 0) {
    improvements.push(`Key concepts to practice next: ${allMissed.join(', ')}.`);
  }

  const readinessLabel =
    overallScore >= 75
      ? 'Strong Fit — Recommended for HR/Technical round'
      : overallScore >= 55
      ? 'Moderate Fit — Consider screening follow-up'
      : 'Needs Improvement — Below screening benchmark';

  const summary =
    mode === 'screening'
      ? `AI Screening Score: ${overallScore}/100 (${readinessLabel}). Technical: ${technicalScore}%, Communication: ${communicationScore}%, Problem Depth: ${confidenceScore}%.`
      : `Mock Interview Score: ${overallScore}/100. Technical: ${technicalScore}%, Communication: ${communicationScore}%, Confidence & Depth: ${confidenceScore}%.`;

  return {
    overallScore,
    technicalScore,
    communicationScore,
    confidenceScore,
    evaluatedAnswers,
    strengths,
    improvements,
    summary,
    engine: 'rubric-nlp',
  };
}

module.exports = {
  generateInterviewQuestions,
  evaluateSession,
  evaluateAnswerDeterministically,
};
