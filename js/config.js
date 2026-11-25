// All tunable constants live here. Edit freely; the app reads nothing else for these values.
export const CONFIG = {
  // --- Scoring -------------------------------------------------------------
  scoring: {
    maxScore: 1.0,          // first-attempt correct, no hints
    hintPenalty: 0.1,       // subtracted per hint used
    attemptPenalty: 0.25,   // subtracted per extra attempt beyond the first
    maxAttempts: 3,         // attempts per question (per numeric part for long answers)
    maxHints: 3,
    minScore: 0,
  },

  // --- Answer checking -----------------------------------------------------
  checking: {
    relTol: 0.02,           // default ±2% relative tolerance for numeric answers
    absTolFloor: 1e-9,      // absolute floor so answers of exactly 0 can be checked
    mcqDistractorMinGap: 0.04, // numeric MCQ options must differ from each other by ≥4%
  },

  // --- Topic selection -----------------------------------------------------
  selection: {
    topicsPerSet: 3,               // each from a different course
    accuracyBoost: 1.5,            // weight = course_weight × (1 + boost × (1 − recent_accuracy))
    unattemptedAccuracy: 0.3,      // recent accuracy assumed for never-attempted topics
    recentWindow: 10,              // "recent accuracy" = mean score of last N questions in a topic
    questionTypes: ['mcq', 'short', 'long'], // one of each per topic
    avoidRepeatBankWindow: 20,     // prefer bank questions not seen in the last N picks
  },

  // --- Weekly cycle --------------------------------------------------------
  week: {
    timeZone: 'Australia/Sydney', // week resets Monday 00:00 in this zone
    minimumQuestions: 9,          // weekly minimum (3 topics × 3 questions)
  },

  // --- Upcoming-course readiness (used from Stage 3) -----------------------
  readiness: {
    unattemptedAccuracy: 0.0,     // prerequisite never practised counts as 0 readiness
  },

  storageKey: 'v4r.state.v1',
  stateVersion: 1,
};
