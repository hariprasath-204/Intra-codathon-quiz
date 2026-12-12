import { NextResponse } from "next/server";
import { db } from "@/lib/firebase";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { QuizQuestion, QuizRound } from "@/lib/quiz-types";

// Seed questions to store directly in DB if not already present in Firestore
const INITIAL_DB_QUESTIONS: QuizQuestion[] = [
  // Round 1: Classic MCQ
  {
    id: "q-mcq-1",
    roundId: "round-1",
    type: "mcq",
    question: "Which data structure uses the LIFO (Last In First Out) principle?",
    options: ["Queue", "Stack", "Binary Search Tree", "Linked List"],
    correctOption: 1,
  },
  {
    id: "q-mcq-2",
    roundId: "round-1",
    type: "mcq",
    question: "In JavaScript, which operator is known as the Nullish Coalescing Operator?",
    options: ["||", "??", "?.", "&&"],
    correctOption: 1,
  },
  {
    id: "q-mcq-3",
    roundId: "round-1",
    type: "mcq",
    question: "What is the average time complexity of searching an element in a Hash Table?",
    options: ["O(1)", "O(log n)", "O(n)", "O(n log n)"],
    correctOption: 0,
  },

  // Round 2: Letter Hunt
  {
    id: "q-lh-1",
    roundId: "round-2",
    type: "letter-hunt",
    question: "What is the name of the popular open-source frontend library created by Meta for declarative component-based UI?",
    answer: "REACT",
    extraLetters: "PYTHNZ",
  },
  {
    id: "q-lh-2",
    roundId: "round-2",
    type: "letter-hunt",
    question: "Which high-level programming language created by Guido van Rossum is widely celebrated in AI and Data Science?",
    answer: "PYTHON",
    extraLetters: "JAVACX",
  },
  {
    id: "q-lh-3",
    roundId: "round-2",
    type: "letter-hunt",
    question: "What is the networking security protocol that encrypts HTTP communications over TLS/SSL?",
    answer: "HTTPS",
    extraLetters: "WIFIKL",
  },

  // Round 3: Picture Link
  {
    id: "q-pl-1",
    roundId: "round-3",
    type: "picture-link",
    question: "Identify the modern cloud container engine connecting these visual clues:",
    images: [
      "https://images.unsplash.com/photo-1544256718-3bcf237f3974?w=480&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1518770660439-4636190af475?w=480&auto=format&fit=crop&q=80",
    ],
    answer: "DOCKER",
    alternateAnswers: ["CONTAINER", "DOCKER CONTAINER"],
  },
  {
    id: "q-pl-2",
    roundId: "round-3",
    type: "picture-link",
    question: "Identify the fundamental web styling technology represented by these imagery concepts:",
    images: [
      "https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?w=480&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=480&auto=format&fit=crop&q=80",
    ],
    answer: "CSS",
    alternateAnswers: ["CASCADING STYLE SHEETS", "CSS3"],
  },

  // Round 4: Match the Order
  {
    id: "q-match-1",
    roundId: "round-4",
    type: "match-order",
    question: "Match each prominent programming language with its primary creator/designer:",
    instruction: "Tap a programming language on the left, then tap its creator on the right.",
    pairs: [
      { id: "p1", question: "Python", answer: "Guido van Rossum" },
      { id: "p2", question: "JavaScript", answer: "Brendan Eich" },
      { id: "p3", question: "C++", answer: "Bjarne Stroustrup" },
      { id: "p4", question: "Java", answer: "James Gosling" },
    ],
  },
  {
    id: "q-match-2",
    roundId: "round-4",
    type: "match-order",
    question: "Match each database management system with its primary architectural paradigm:",
    instruction: "Tap a database on the left, then tap its paradigm on the right.",
    pairs: [
      { id: "m1", question: "MongoDB", answer: "Document Store" },
      { id: "m2", question: "PostgreSQL", answer: "Relational (SQL)" },
      { id: "m3", question: "Redis", answer: "In-Memory Key-Value" },
      { id: "m4", question: "Neo4j", answer: "Graph Database" },
    ],
  },
];

const INITIAL_DB_ROUNDS: QuizRound[] = [
  {
    id: "round-1",
    roundNumber: 1,
    type: "mcq",
    title: "Round 1: Classic MCQ",
    enabled: true,
    secondsPerQuestion: 60,
    marksPerQuestion: 2,
  },
  {
    id: "round-2",
    roundNumber: 2,
    type: "letter-hunt",
    title: "Round 2: Letter Hunt",
    enabled: true,
    secondsPerQuestion: 60,
    marksPerQuestion: 3,
  },
  {
    id: "round-3",
    roundNumber: 3,
    type: "picture-link",
    title: "Round 3: Picture Link",
    enabled: true,
    secondsPerQuestion: 90,
    marksPerQuestion: 4,
  },
  {
    id: "round-4",
    roundNumber: 4,
    type: "match-order",
    title: "Round 4: Match the Order",
    enabled: true,
    secondsPerQuestion: 90,
    marksPerQuestion: 4,
  },
];

export const dynamic = "force-dynamic";
export const revalidate = 0;

let cachedQuizData: { rounds: QuizRound[]; questions: QuizQuestion[] } | null = null;
let cachedQuizTimestamp = 0;
const QUIZ_CACHE_TTL_MS = 15000;

export async function GET() {
  try {
    if (!db) {
      return NextResponse.json({
        success: true,
        rounds: INITIAL_DB_ROUNDS,
        questions: INITIAL_DB_QUESTIONS,
        source: "memory_fallback",
      });
    }

    const now = Date.now();
    if (cachedQuizData && now - cachedQuizTimestamp < QUIZ_CACHE_TTL_MS) {
      return NextResponse.json({
        success: true,
        rounds: cachedQuizData.rounds,
        questions: cachedQuizData.questions,
        source: "firestore_cached",
      });
    }

    const docRef = doc(db, "quiz_data", "main");
    const snap = await getDoc(docRef);

    if (snap.exists()) {
      const data = snap.data();
      cachedQuizData = {
        rounds: data.rounds || INITIAL_DB_ROUNDS,
        questions: data.questions || [],
      };
      cachedQuizTimestamp = now;
      return NextResponse.json({
        success: true,
        rounds: cachedQuizData.rounds,
        questions: cachedQuizData.questions,
        source: "firestore",
      });
    }

    // First time: Seed directly into Firestore DB
    const initialData = {
      rounds: INITIAL_DB_ROUNDS,
      questions: INITIAL_DB_QUESTIONS,
      lastUpdated: new Date().toISOString(),
    };
    await setDoc(docRef, initialData);

    return NextResponse.json({
      success: true,
      rounds: initialData.rounds,
      questions: initialData.questions,
      source: "firestore_seeded",
    });
  } catch (err: any) {
    console.error("GET /api/quiz/questions DB error:", err);
    return NextResponse.json(
      { success: false, error: err.message },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { rounds, questions } = body;

    if (!db) {
      return NextResponse.json({ success: true, message: "Saved locally" });
    }

    const docRef = doc(db, "quiz_data", "main");
    await setDoc(
      docRef,
      {
        ...(rounds ? { rounds } : {}),
        ...(questions ? { questions } : {}),
        lastUpdated: new Date().toISOString(),
      },
      { merge: true }
    );

    cachedQuizData = null;
    cachedQuizTimestamp = 0;

    return NextResponse.json({
      success: true,
      message: "Data successfully persisted to Firestore DB",
    });
  } catch (err: any) {
    console.error("POST /api/quiz/questions DB error:", err);
    return NextResponse.json(
      { success: false, error: err.message },
      { status: 500 }
    );
  }
}
