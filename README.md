# NeoScorer - Modern Cricket Scoring Platform

<div align="center">

![NeoScorer Logo](https://img.shields.io/badge/NeoScorer-Live%20Scoring-blue?style=for-the-badge)
![Version](https://img.shields.io/badge/version-1.0.0-green?style=for-the-badge)
![License](https://img.shields.io/badge/license-MIT-blue?style=for-the-badge)

**A modern, real-time cricket scoring application with live match stats and broadcasting capabilities.**

[Features](#features) • [Tech Stack](#tech-stack) • [Setup](#setup--installation) • [Usage](#usage)

</div>

---

## 📋 Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Database Schema](#database-schema)
- [Authentication & Authorization](#authentication--authorization)
- [Real-Time System](#real-time-system)
- [Match Stats](#match-stats)
- [User Roles & Views](#user-roles--views)
- [Application Routes](#application-routes)
- [Key Components](#key-components)
- [Edge Functions](#edge-functions)
- [Setup & Installation](#setup--installation)
- [Environment Variables](#environment-variables)
- [Deployment](#deployment)

---

## 🎯 Overview

NeoScorer is a comprehensive cricket match management platform designed for modern cricket scoring needs:

- **Scorers/Admins**: Complete match control with intuitive ball-by-ball scoring interface
- **Viewers**: Real-time score updates with live statistics
- **Broadcasters**: TV-optimized dashboard perfect for large-screen displays

Built with modern web technologies, NeoScorer provides seamless real-time updates, comprehensive match statistics, and match stats to enhance the cricket viewing experience.

---

## ✨ Features

### Core Features

- ⚡ **Real-time scoring** with instant updates across all connected devices
- 🏆 **Ball-by-ball tracking** with comprehensive delivery types and dismissal modes
- 📊 **Live statistics** including run rates, strike rates, and bowling figures
- 📈 **Match stats** with run rates, required rate and a rough win estimate
- 📱 **Responsive design** optimized for desktop, tablet, and mobile devices
- 📺 **TV dashboard** with large-screen optimized interface for broadcasting

### Match Management

- 📋 **Team & player management** with detailed profiles and statistics
- 🎯 **Multiple match formats** supporting various over limits
- ⏸️ **Break management** with automated timers for innings and drinks breaks
- 🔄 **Undo/redo functionality** for easy correction of scoring errors

### Real-Time Technology

- 📡 **WebSocket connections** for instant live updates
- 🔄 **Automatic fallback** to polling for network reliability
- 🎉 **Celebration animations** for boundaries, wickets, and milestones

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                         CLIENT LAYER                                 │
├───────────────────┬───────────────────┬─────────────────────────────┤
│   Admin/Scorer    │   Viewer Page     │      TV Dashboard           │
│   (/admin)        │   (/live/:id)     │      (/tv/:id)              │
│                   │                   │                              │
│ • Match scoring   │ • Real-time view  │ • Large-screen optimized    │
│ • Team management │ • Live stats      │ • High contrast             │
│ • User roles      │ • Ball-by-ball    │ • Auto-refresh              │
└───────────────────┴───────────────────┴─────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────────┐
│                      APPLICATION LAYER                               │
├─────────────────────────────────────────────────────────────────────┤
│  React 18 + TypeScript + Vite                                        │
│  ├── React Router (routing)                                          │
│  ├── TanStack Query (server state)                                   │
│  ├── Zustand/Context (local state)                                   │
│  └── Framer Motion (animations)                                      │
└─────────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────────┐
│                       BACKEND LAYER (Supabase)                       │
├───────────────────────────────────────────────────────────────────┬─┤
│                    Supabase Services                               │ │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐                │ │
│  │   Auth      │  │  Database   │  │  Realtime   │                │ │
│  │             │  │  (Postgres) │  │             │                │ │
│  │ • Email/Pwd │  │ • Tables    │  │ • Channels  │                │ │
│  │ • Sessions  │  │ • Views     │  │ • Events    │                │ │
│  │ • JWT       │  │ • RLS       │  │ • Broadcast │                │ │
│  └─────────────┘  └─────────────┘  └─────────────┘                │ │
├───────────────────────────────────────────────────────────────────┤ │
│                    Edge Functions                                  │ │
│  ┌─────────────────────────────────────────────────────────────┐  │ │
│  │  cricket-ai-insights                                         │  │ │
│  │  • Unused; the app never calls it                            │  │ │
│  │  • Win probability calculation                               │  │ │
│  │  • Key factors identification                                │  │ │
│  └─────────────────────────────────────────────────────────────┘  │ │
└───────────────────────────────────────────────────────────────────┴─┘
```

### Data Flow

```
┌──────────┐     ┌──────────┐     ┌──────────┐     ┌──────────┐
│  Scorer  │────▶│ Supabase │────▶│ Realtime │────▶│ Viewers  │
│  (Admin) │     │    DB    │     │ Channel  │     │ (Live)   │
└──────────┘     └──────────┘     └──────────┘     └──────────┘
     │                │                                  │
     │                ▼                                  │
     │         ┌──────────┐                              │
     │         │ innings_ │                              │
     │         │ summary  │◀─────────────────────────────┘
     │         │  (view)  │      (polling fallback)
     │         └──────────┘
     │                │
     ▼                ▼
┌──────────┐     ┌──────────┐
│   Edge   │────▶│   AI     │
│ Function │     │ Provider │
└──────────┘     └──────────┘
```

---

## 🛠️ Tech Stack

### Frontend

| Technology          | Purpose                             |
| ------------------- | ----------------------------------- |
| **React 18**        | UI library with concurrent features |
| **TypeScript**      | Type-safe development               |
| **Vite**            | Fast build tool and dev server      |
| **Tailwind CSS**    | Utility-first styling               |
| **shadcn/ui**       | Accessible component library        |
| **Framer Motion**   | Smooth animations                   |
| **TanStack Query**  | Server state management             |
| **React Router v6** | Client-side routing                 |
| **Recharts**        | Data visualization                  |
| **Lucide React**    | Icon library                        |

### Backend (Supabase)

| Technology             | Purpose                      |
| ---------------------- | ---------------------------- |
| **Supabase**           | Backend-as-a-Service         |
| **PostgreSQL**         | Primary database             |
| **Row Level Security** | Fine-grained access control  |
| **Realtime**           | WebSocket-based live updates |
| **Edge Functions**     | Serverless Deno functions    |

### Libraries

| Library      | Purpose             |
| ------------ | ------------------- |
| **Zod**      | Runtime validation  |
| **date-fns** | Date manipulation   |
| **jsPDF**    | PDF generation      |
| **xlsx**     | Excel export        |
| **Sonner**   | Toast notifications |

---

## 🗄️ Database Schema

### Entity Relationship Diagram

```
┌─────────────────┐       ┌─────────────────┐       ┌─────────────────┐
│   tournaments   │       │     teams       │       │    players      │
├─────────────────┤       ├─────────────────┤       ├─────────────────┤
│ id (PK)         │       │ id (PK)         │       │ id (PK)         │
│ name            │       │ name            │       │ name            │
│ format          │       │ short_name      │       │ role            │
│ status          │       │ logo_url        │       │ team_id (FK)    │
│ overs_per_match │       │ created_at      │       │ jersey_number   │
│ win_points      │       │ updated_at      │       │ created_at      │
│ tie_points      │       └────────┬────────┘       │ updated_at      │
│ loss_points     │                │                └────────┬────────┘
│ no_result_pts   │                │                         │
│ start_date      │                ▼                         │
│ end_date        │       ┌─────────────────┐                │
│ venue           │       │tournament_teams │                │
└────────┬────────┘       ├─────────────────┤                │
         │                │ id (PK)         │                │
         │                │ tournament_id   │                │
         │                │ team_id         │                │
         │                │ group_name      │                │
         │                └─────────────────┘                │
         │                                                   │
         ▼                                                   ▼
┌─────────────────────────────────────────────────────────────────────┐
│                            matches                                   │
├─────────────────────────────────────────────────────────────────────┤
│ id (PK)           │ tournament_id (FK) │ winner_team_id             │
│ team_a_id (FK)    │ status             │ is_super_over              │
│ team_b_id (FK)    │ current_innings    │ parent_match_id            │
│ total_overs       │ toss_winner_id     │ show_summary_on_live       │
│ venue             │ toss_decision      │ is_break_active            │
│ match_date        │ result             │ break_duration_seconds     │
│ created_at        │ updated_at         │ break_started_at           │
└─────────────────────────────────────────────────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────────┐
│                          ball_events                                 │
├─────────────────────────────────────────────────────────────────────┤
│ id (PK)           │ match_id (FK)      │ is_boundary_four           │
│ innings           │ striker_id (FK)    │ is_boundary_six            │
│ over_number       │ non_striker_id     │ is_legal_delivery          │
│ ball_number       │ bowler_id (FK)     │ is_wicket                  │
│ runs              │ fielder_id (FK)    │ wicket_type                │
│ extras_type       │ wicket_player_id   │ is_deleted                 │
│ extras_runs       │ timestamp          │ created_at                 │
└─────────────────────────────────────────────────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────────┐
│                      innings_summary (VIEW)                          │
├─────────────────────────────────────────────────────────────────────┤
│ match_id          │ innings            │ total_runs                 │
│ wickets           │ current_over       │ legal_balls                │
│                   │                    │                            │
│ (Aggregated from ball_events - auto-updates)                        │
└─────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────┐
│                          user_roles                                  │
├─────────────────────────────────────────────────────────────────────┤
│ id (PK)           │ user_id (FK→auth)  │ role (app_role enum)       │
│ created_at        │                    │                            │
│                   │                    │ Values: 'admin' | 'user'   │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 🔐 Authentication & Authorization

### Auth Flow

```
┌──────────┐     ┌──────────┐     ┌──────────┐     ┌──────────┐
│  User    │────▶│  Auth    │────▶│ Supabase │────▶│  JWT     │
│  Login   │     │  Page    │     │   Auth   │     │  Token   │
└──────────┘     └──────────┘     └──────────┘     └──────────┘
                                                         │
                      ┌──────────────────────────────────┘
                      ▼
              ┌──────────────┐
              │  user_roles  │
              │    table     │
              │              │
              │ user_id→role │
              └──────────────┘
                      │
                      ▼
         ┌────────────┴────────────┐
         │                         │
    ┌────▼────┐              ┌────▼────┐
    │  admin  │              │  user   │
    │         │              │         │
    │ /admin  │              │ /live/* │
    │ Full    │              │ View    │
    │ Access  │              │ Only    │
    └─────────┘              └─────────┘
```

### Role-Based Access

| Role          | Permissions                                                                                      |
| ------------- | ------------------------------------------------------------------------------------------------ |
| **admin**     | Full access: Create/edit teams, players, matches, tournaments. Score matches. Manage user roles. |
| **user**      | View-only: Watch live matches, view scorecards, access points table.                             |
| **anonymous** | View-only: Same as user, no account required for viewing.                                        |

---

## 📡 Real-Time System

### Dual-Update Strategy

The application uses a hybrid approach for real-time updates:

```
┌─────────────────────────────────────────────────────────────────┐
│                    Real-Time Update Flow                         │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  Primary: Supabase Realtime (WebSocket)                         │
│  ┌─────────┐     ┌─────────┐     ┌─────────┐                   │
│  │ Scorer  │────▶│ INSERT  │────▶│ Channel │────▶ All Viewers  │
│  │ Action  │     │ Event   │     │ Publish │                   │
│  └─────────┘     └─────────┘     └─────────┘                   │
│                                                                  │
│  Fallback: Polling (every 3 seconds)                            │
│  ┌─────────┐     ┌─────────┐     ┌─────────┐                   │
│  │ Timer   │────▶│ Query   │────▶│ Compare │────▶ Update if    │
│  │ Tick    │     │ Summary │     │ & Diff  │     Different     │
│  └─────────┘     └─────────┘     └─────────┘                   │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## Match Stats

The viewer page works out run rate, projected total, required rate and a rough
win estimate from the score, in the browser. It does not use an AI model.

`supabase/functions/cricket-ai-insights` is an earlier AI function that the app
does not call. If it is still deployed, delete it.

---

## 🚀 Setup & Installation

### Prerequisites

- Node.js 18+ (LTS recommended)
- npm or bun package manager

### Local Development

```bash
# Clone the repository
git clone <repository-url>

# Navigate to project
cd neoscorer

# Install dependencies
npm install

# Start development server
npm run dev
```

---

## 🔑 Environment Variables

Create a `.env` file in the root folder:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_PUBLISHABLE_KEY=your_supabase_anon_key
VITE_SUPABASE_PROJECT_ID=your_supabase_project_id
```

### Edge Function Secrets (Supabase)

Set these inside Supabase → Project Settings → Edge Functions → Secrets:

```env
SUPABASE_URL=your_supabase_project_url
SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
AI_PROVIDER_API_KEY=your_ai_provider_key
```

---

## 🌐 Deployment

### Deploy on Vercel

1. Push code to GitHub
2. Import the repository into Vercel
3. Add Environment Variables in Vercel Project Settings
4. Deploy 🚀

### Supabase Configuration

1. Enable Email Authentication Provider
2. Set Site URL to your deployed domain
3. Add Redirect URLs if required

---

## 📝 License

MIT License - See LICENSE file for details

---

## 🤝 Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

---

<div align="center">

**NeoScorer — Built for modern cricket scoring.**

</div>
