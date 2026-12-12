# nl-quiz

# ONE DAY INTRACODATHON 2k26 — Official Competition Platform

> **Ayya Nadar Janaki Ammal College (Autonomous)**  
> Department of Computer Applications (MCA)  
> Sivakasi - 626124, Tamil Nadu, India  

---

## Overview
**ONE DAY INTRACODATHON 2k26** is a One Day IntraCodathon collegiate competition platform built with Next.js (App Router), TypeScript, Tailwind CSS, Firebase Firestore, and Cloudinary.

### 4 Competition Rounds
1. **Classic MCQ**: Question with 4 options, one correct answer.
2. **Letter Hunt**: Text question with scrambled interactive letter tiles.
3. **Picture Link**: Multi-image visual association with Cloudinary storage.
4. **Match the Order**: Interactive paired questions and answers.

### Key Architectural Highlights
- **Silent Evaluation**: Real-time scoring calculated secretly for organizers only; candidates see no scores or marks.
- **Strict Proctoring**: Fullscreen lock enforced immediately upon examination entry.
- **Dynamic Config**: Centralized configuration via `config/quiz-config.ts` and Firebase Firestore.
- **Admin Control Center**: Rounds, Questions, Timer Settings, and Leaderboard results export.
