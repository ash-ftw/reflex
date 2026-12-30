🧠 Reflex

Your AI-powered emotional fitness companion for building resilience, self-awareness, and mental well-being through personalized daily guidance.

Overview

Reflex is an AI-driven emotional fitness platform designed to help users develop emotional resilience, self-awareness, and healthier habits through continuous reflection and personalized support.

Unlike traditional journaling or mood-tracking apps, Reflex actively understands a user's emotional state, identifies patterns over time, and provides actionable interventions tailored to their unique circumstances.

The platform evolves alongside the user, creating a dynamic emotional profile that becomes increasingly personalized with every interaction.

The concept aligns with emerging AI-powered wellness systems that use conversational interfaces and adaptive user modeling to provide personalized support.

✨ Core Features
Daily Emotional Check-Ins

Users can communicate naturally:

I'm feeling overwhelmed with work.

I haven't been sleeping well lately.

Today was better than yesterday.

Reflex analyzes emotional signals and updates the user's evolving emotional profile.

AI Emotional Intelligence Engine

Analyzes:

Mood patterns
Emotional triggers
Stress indicators
Burnout risk
Motivation trends
Behavioral changes
Personalized Action Plans

Generates:

Daily reflection prompts
Mindfulness exercises
Emotional regulation techniques
Productivity suggestions
Stress management plans
Wellness recommendations
Emotional Trend Tracking

Monitor:

Mood history
Weekly emotional trends
Resilience score
Stress score
Recovery progress
Habit consistency
AI Coach

Provides:

Supportive conversations
Guided self-reflection
Personalized encouragement
Goal accountability
Emotional insight generation
Knowledge & Learning System

Teaches users about:

Emotional intelligence
Stress management
Cognitive biases
Habit formation
Mental fitness
Personal growth
Smart Journaling

Convert daily thoughts into:

Structured reflections
Key insights
Emotional summaries
Growth milestones
🏗 Architecture

Browser (React, TanStack Start)
 │
 ▼
TanStack server functions (src/lib/*.functions.ts)
 │
 ├── safety.ts      Crisis screening and AI output guardrails
 ├── ai.server.ts   Every model call: consent, daily limit, timeout, validation
 │        └── Gemini API
 └── Supabase       Auth and Postgres, with row-level security on every table

⚙️ Tech Stack

React 19, TypeScript, Tailwind CSS, TanStack Start, Recharts, Supabase, AI SDK, Gemini.

Model calls run in the TypeScript server layer, not FastAPI, because the app already had one.
See docs/PRD.md for the requirements and where each one lives.

🛠 Setup

1. Install: `bun install`
2. Copy `.env.example` to `.env` and fill it in. Never commit `.env`.
3. Apply `supabase/migrations` to your Supabase project: `npx supabase link`, then `npx supabase db push`.
4. In Supabase Auth settings, add `<your site>/reset-password` to the redirect URLs.
5. For Google sign-in, enable the Google provider in Supabase Auth and add `<your site>/dashboard` to the redirect URLs.
6. Run: `npm run dev`

For production, `npm run build` then `npm start`. The build detects Vercel, Netlify and
Cloudflare when it runs on them; anywhere else it produces a Node server.

No Supabase project or API key? Run the app on a local stand-in, with data kept in memory:

    npm run dev:backend
    npm run dev:local

Checks: `npm test`, `npm run typecheck`, `npm run lint`

🎯 Key Modules
Emotional Analysis Engine

Detects:

Stress
Anxiety
Motivation
Confidence
Burnout indicators
Adaptive Memory System

Maintains:

User preferences
Emotional history
Goals
Challenges
Behavioral patterns
Recommendation Engine

Creates personalized:

Daily exercises
Journaling prompts
Wellness activities
Reflection tasks
🚀 Future Roadmap
Phase 1
Daily Check-ins
AI Coach
Mood Tracking
Journaling
Phase 2
Emotional Analytics
Personalized Learning
Habit Tracking
Wellness Plans
Phase 3
Voice Conversations
AI Therapist Assistant
Predictive Burnout Detection
Multi-Modal Analysis
Phase 4
Digital Emotional Twin
Long-Term Growth Insights
Team Wellness Dashboard
Enterprise Platform
🌟 Vision

Reflex aims to become a Personal Emotional Operating System that helps individuals understand themselves better, build resilience, and continuously improve their emotional well-being through AI-guided self-reflection and growth.

License

MIT License

Author

Built by Ashish Jacob

Reflex — Train Your Mind Like You Train Your Body.
