# Reflex: Product Requirements

## 1. Overview

Reflex is an AI-powered emotional fitness and personal growth platform. It works as a personal AI companion where users record daily moods, write journal entries and receive personalized suggestions. It is intended for general wellness support and does not provide medical diagnosis or treatment.

## 2. Problem statement

People experience stress, sadness, frustration and lack of motivation, but often do not understand why these feelings recur. Existing mood-tracking applications mainly focus on recording emotions and offer limited analysis or personalized guidance.

## 3. Goals and non-goals

Goals:

- Help users record and understand their emotions.
- Identify emotional patterns, recurring triggers and changes in motivation.
- Provide personalized suggestions, journaling prompts and action plans.
- Show progress through clear visualizations.
- Encourage self-reflection and healthier daily habits.

Non-goals (initial version):

- Medical or psychiatric diagnosis, therapy or medication advice.
- Acting as an emergency or crisis service.
- Training a large language model from scratch.

## 4. Target users

Adults, such as college students and working professionals, who want to manage everyday stress and build better habits.

| User need                                 | How Reflex helps              |
| ----------------------------------------- | ----------------------------- |
| "I want to log how I feel quickly."       | Daily check-in                |
| "I want to write about my day."           | Smart journaling with prompts |
| "I want to know what keeps stressing me." | AI analysis and dashboard     |
| "I want something practical to do."       | AI coach and action plans     |

## 5. User journey

1. The user registers and creates a profile.
2. The user records a mood and, optionally, writes a journal entry.
3. The AI analyses the entry and identifies emotional indicators.
4. Reflex offers supportive suggestions and activities.
5. The user reviews history and progress on the dashboard.

## 6. Functional requirements

Must = needed for the first release, Should = important, Could = if time permits. The last column says where each one is implemented.

| ID   | Module                | Requirement                                                                                  | Priority | Where                                          |
| ---- | --------------------- | -------------------------------------------------------------------------------------------- | -------- | ---------------------------------------------- |
| FR1  | User management       | Register, log in, log out and reset password                                                 | Must     | `routes/auth.tsx`, `routes/reset-password.tsx` |
| FR2  | User management       | View and edit profile and preferences                                                        | Must     | `settings.tsx`                                 |
| FR3  | Daily check-in        | Select a mood with an optional note                                                          | Must     | `dashboard.tsx`                                |
| FR4  | Daily check-in        | Store mood history with date and time                                                        | Must     | `history.tsx`                                  |
| FR5  | Smart journaling      | Create, view, edit and delete journal entries                                                | Must     | `journal.tsx`                                  |
| FR6  | Smart journaling      | Offer AI-generated reflection prompts                                                        | Should   | `journal.functions.ts`                         |
| FR7  | AI emotional analysis | Detect emotional indicators and likely triggers in entries                                   | Must     | `checkin.functions.ts`, `journal.functions.ts` |
| FR8  | AI emotional analysis | Identify recurring patterns across entries                                                   | Should   | `insights.ts`                                  |
| FR9  | AI personal coach     | Give supportive, non-clinical suggestions based on current input and history                 | Must     | `coach.tsx`, micro-actions on `dashboard.tsx`  |
| FR10 | Adaptive memory       | Retain relevant preferences and context                                                      | Should   | `ai.server.ts`                                 |
| FR11 | Adaptive memory       | Let users view, correct, delete or switch off stored memory                                  | Should   | `settings.tsx`                                 |
| FR12 | Analytics dashboard   | Show weekly trends, monthly distribution and pattern changes                                 | Must     | `insights.tsx`                                 |
| FR13 | Action plans          | Generate activities and self-improvement plans from patterns and goals                       | Should   | `plans.functions.ts`                           |
| FR14 | Action plans          | Mark activities complete and track progress                                                  | Could    | `plans.tsx`                                    |
| FR15 | Safety                | Detect signs of crisis and show helpline and emergency guidance in place of routine coaching | Must     | `safety.ts`, `CrisisResources.tsx`             |
| FR16 | Privacy               | Let users export and delete their account and data                                           | Should   | `settings.tsx`                                 |

## 7. AI approach

Reflex uses a pretrained large language model through an API. Gemini is the primary model; GPT and Claude are possible alternatives.

- Input: the journal entry, selected mood and relevant stored context.
- Processing: the backend builds the prompt and calls the model; API keys stay on the server.
- Output: structured data that is validated before saving or display.
- Guardrails: no diagnosis, supportive tone, crisis handling and a fallback message if the model fails.

Dedicated machine learning models for emotion classification may be considered later.

## 8. Technology stack

| Layer    | Technology                                                |
| -------- | --------------------------------------------------------- |
| Frontend | React, TypeScript, Tailwind CSS, TanStack Start, Recharts |
| Backend  | Proposed: Python, FastAPI                                 |
| Database | PostgreSQL / Supabase                                     |
| AI       | Gemini API, AI SDK                                        |
| Tools    | VS Code, Git, GitHub, Docker                              |

The PRD left two points to confirm. As built: model calls go through the TypeScript server layer, not FastAPI, and Supabase handles authentication as well as the database.

## 9. Data model

| Entity             | Table                                             |
| ------------------ | ------------------------------------------------- |
| User               | `profiles` (with Supabase `auth.users`)           |
| MoodCheckIn        | `checkins` (holds its own analysis), `microtasks` |
| JournalEntry       | `journal_entries`                                 |
| Analysis           | `analyses`                                        |
| MemoryItem         | `memory_items`                                    |
| ActionPlan         | `action_plans`, `plan_activities`                 |
| Coach conversation | `coach_messages`                                  |

## 10. Non-functional requirements

- Security: HTTPS, hashed passwords and per-user access control on all records.
- Privacy: explicit consent before journal text is sent to the AI provider; review the provider's data-use terms; use only test data during development.
- Performance: ordinary pages load within 3 seconds; AI responses arrive within 10 seconds, with a loading state.
- Usability: responsive on mobile and desktop; a check-in takes under 1 minute.
- Reliability: mood and journal entries are saved even if AI analysis fails.

## 11. Success criteria

- All Must requirements work end to end and pass testing.
- Users can complete registration, check-in, journaling and dashboard review without help.
- AI output is relevant on a prepared set of sample entries, reviewed manually.
- Every crisis test case shows the safety guidance.

## 12. Risks and mitigations

| Risk                                 | Mitigation                                                  |
| ------------------------------------ | ----------------------------------------------------------- |
| Inaccurate or unsuitable AI response | Prompt guardrails, output validation, user feedback         |
| User in serious distress             | Crisis detection, helpline details, clear limits of the app |
| Exposure of sensitive journal data   | Access control, encryption, data deletion                   |
| API cost, rate limits or outage      | Usage limits, retries, fallback message                     |
| Scope too large for the semester     | Build Must items first                                      |

## 13. Delivery phases

1. Requirements, UI design, database design
2. Authentication, check-ins, journaling
3. AI analysis, coach, safety handling
4. Dashboard, adaptive memory, action plans
5. Testing, deployment, documentation

## 14. Uniqueness and expected outcome

Reflex combines mood tracking, AI-based emotional analysis, adaptive memory and personalized recommendations in one platform. The expected outcome is an interactive wellness companion that helps users monitor emotions, recognize recurring patterns and develop healthier daily habits.
