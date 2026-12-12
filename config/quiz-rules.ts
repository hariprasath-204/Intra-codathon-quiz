export interface QuizRuleSection {
  id: number;
  title: string;
  points: string[];
}

/**
 * Official Quiz Rules & Protocols displayed on /exam/instructions.
 * Edit this file directly to update rules without waiting for database fetches.
 * Sections or bullet points mentioning deactivated rounds are automatically hidden.
 */
export const QUIZ_RULE_SECTIONS: QuizRuleSection[] = [
  {
    id: 1,
    title: "Competition Structure & Rounds",
    points: [
      "The event consists of 4 rounds: Round 1 (Classic MCQ), Round 2 (Letter Hunt) and Round 3 (Match the Order).",
      "Questions within each round are randomized for every team.",
      "Once a round is submitted, you cannot return to modify previous answers.",
    ],
  },
  {
    id: 2,
    title: "Synchronized Timer & Auto-Advance",
    points: [
      "Each question runs on an independent countdown timer configured for that round.",
      "Click 'Submit Answer' to record your response and move to the next question.",
      "If the question timer reaches 00:00, your current selection is automatically saved and the terminal advances.",
    ],
  },
  {
    id: 3,
    title: "Scoring & Tie-Breaker Policy",
    points: [
      "Scores are calculated silently on the server; no marks are displayed during the live quiz.",
      "Round 4 (Match the Order) awards proportional partial credit based on the number of correctly linked pairs.",
      "Rankings are determined by Total Score first, followed by least Time Taken as the tie-breaker.",
    ],
  },
  {
    id: 4,
    title: "Fullscreen & Proctoring Discipline",
    points: [
      "The examination terminal must remain in fullscreen mode for the entire duration of the quiz.",
      "Switching tabs, minimizing the browser, or exiting fullscreen is logged as a violation.",
      "Copy, cut, paste, right-click, and developer tools shortcuts are strictly disabled.",
    ],
  },
  {
    id: 5,
    title: "One Workstation Per Team",
    points: [
      "Each team is permitted to participate strictly from a single PC or laptop.",
      "Concurrent logins from multiple devices using the same Team ID are automatically blocked.",
      "If your browser closes unexpectedly, contact the Lab Invigilator or Admin to reset your session lock.",
    ],
  },
  {
    id: 6,
    title: "Event Conclusion & Grace Period",
    points: [
      "When the Administrator concludes the event, a 1-minute grace period is granted to finish your active question.",
      "At the end of the grace period, all progress is automatically saved and submitted to the leaderboard.",
    ],
  },
];
