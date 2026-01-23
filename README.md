# CricketScore - Professional Cricket Scoring & Analytics Platform

<div align="center">

![CricketScore Logo](https://img.shields.io/badge/CricketScore-Live%20Scoring-blue?style=for-the-badge)
![Version](https://img.shields.io/badge/version-1.0.0-green?style=for-the-badge)
![License](https://img.shields.io/badge/license-MIT-blue?style=for-the-badge)

**A real-time cricket scoring application with AI-powered analytics, tournament management, and live broadcasting capabilities.**

[Live Demo](#) • [Features](#features) • [Architecture](#architecture) • [Database Schema](#database-schema) • [API Reference](#api-reference)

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
- [AI Insights Engine](#ai-insights-engine)
- [User Roles & Views](#user-roles--views)
- [Application Routes](#application-routes)
- [Key Components](#key-components)
- [Edge Functions](#edge-functions)
- [Setup & Installation](#setup--installation)
- [Environment Variables](#environment-variables)
- [Deployment](#deployment)

---

## 🎯 Overview

CricketScore is a comprehensive cricket match management platform designed for:

- **Scorers/Admins**: Full match control, ball-by-ball scoring, team/player management
- **Viewers**: Real-time score updates without page refreshes
- **Broadcasters**: TV-optimized dashboard for large-screen displays

The platform supports complete tournament lifecycle management including round-robin leagues, knockout stages, and group-stage formats with automatic points table calculation.

---

## ✨ Features

### Core Scoring
- ⚡ **Ball-by-ball scoring** with undo/redo functionality
- 🏏 **All delivery types**: Runs, boundaries (4s/6s), extras (wides, no-balls, byes, leg-byes)
- 🎯 **All dismissal modes**: Bowled, caught, LBW, run-out, stumped, hit-wicket, retired, timed-out
- 📊 **Live statistics**: Batsman/bowler stats, run rates, projections

### Match Management
- 🏆 **Tournament support**: League, round-robin, knockout, group+knockout formats
- 📋 **Points table**: Auto-calculated with Net Run Rate (NRR)
- 🔄 **Super Over**: Seamless tie-breaker support
- ⏸️ **Break management**: Innings break, drinks break with timer

### Real-Time Features
- 📡 **Live updates**: Supabase real-time subscriptions
- 🔄 **Fallback polling**: 3-second backup for network stability
- 🎉 **Celebration overlays**: Wickets, boundaries, milestones

### AI Analytics
- 🤖 **Match predictions**: AI-powered win probability
- 📈 **Situation analysis**: Key factors affecting match outcome
- 🎯 **Projected scores**: Run rate-based projections

### Export & Reporting
- 📄 **PDF scorecards**: Full match summary export
- 📊 **Excel export**: Detailed statistics spreadsheet
- 📋 **Match summary**: Comprehensive end-of-match reports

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
│                       BACKEND LAYER (Lovable Cloud)                  │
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
│  │  • Match analysis via Lovable AI Gateway                     │  │ │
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
│ Function │     │ Gateway  │
└──────────┘     └──────────┘
```

---

## 🛠️ Tech Stack

### Frontend
| Technology | Purpose |
|------------|---------|
| **React 18** | UI library with concurrent features |
| **TypeScript** | Type-safe development |
| **Vite** | Fast build tool and dev server |
| **Tailwind CSS** | Utility-first styling |
| **shadcn/ui** | Accessible component library |
| **Framer Motion** | Smooth animations |
| **TanStack Query** | Server state management |
| **React Router v6** | Client-side routing |
| **Recharts** | Data visualization |
| **Lucide React** | Icon library |

### Backend (Lovable Cloud)
| Technology | Purpose |
|------------|---------|
| **Supabase** | Backend-as-a-Service |
| **PostgreSQL** | Primary database |
| **Row Level Security** | Fine-grained access control |
| **Realtime** | WebSocket-based live updates |
| **Edge Functions** | Serverless Deno functions |
| **Lovable AI Gateway** | AI model integration |

### Libraries
| Library | Purpose |
|---------|---------|
| **Zod** | Runtime validation |
| **date-fns** | Date manipulation |
| **jsPDF** | PDF generation |
| **xlsx** | Excel export |
| **Sonner** | Toast notifications |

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

### Tables Detail

#### `teams`
Stores cricket team information.

| Column | Type | Nullable | Default | Description |
|--------|------|----------|---------|-------------|
| id | uuid | No | gen_random_uuid() | Primary key |
| name | text | No | - | Full team name |
| short_name | text | No | - | Abbreviated name (e.g., "IND") |
| logo_url | text | Yes | - | Team logo URL |
| created_at | timestamptz | No | now() | Creation timestamp |
| updated_at | timestamptz | No | now() | Last update timestamp |

#### `players`
Stores player profiles linked to teams.

| Column | Type | Nullable | Default | Description |
|--------|------|----------|---------|-------------|
| id | uuid | No | gen_random_uuid() | Primary key |
| name | text | No | - | Player full name |
| role | player_role | No | 'batsman' | Player role enum |
| team_id | uuid | No | - | Foreign key to teams |
| jersey_number | integer | Yes | - | Player jersey number |
| created_at | timestamptz | No | now() | Creation timestamp |
| updated_at | timestamptz | No | now() | Last update timestamp |

**Player Role Enum**: `'batsman' | 'bowler' | 'all_rounder' | 'wicket_keeper'`

#### `matches`
Central match management table.

| Column | Type | Nullable | Default | Description |
|--------|------|----------|---------|-------------|
| id | uuid | No | gen_random_uuid() | Primary key |
| team_a_id | uuid | No | - | First team |
| team_b_id | uuid | No | - | Second team |
| total_overs | integer | No | 20 | Match format |
| status | match_status | No | 'scheduled' | Match state |
| current_innings | integer | Yes | 1 | Current innings (1 or 2) |
| toss_winner_id | uuid | Yes | - | Toss winning team |
| toss_decision | text | Yes | - | 'bat' or 'bowl' |
| venue | text | Yes | - | Match venue |
| match_date | timestamptz | Yes | - | Scheduled date |
| result | text | Yes | - | Match result description |
| winner_team_id | uuid | Yes | - | Winning team |
| is_super_over | boolean | Yes | false | Super over flag |
| parent_match_id | uuid | Yes | - | Parent match for super over |
| tournament_id | uuid | Yes | - | Tournament reference |
| show_summary_on_live | boolean | Yes | false | Show summary overlay |
| is_break_active | boolean | Yes | false | Break in progress |
| break_duration_seconds | integer | Yes | 300 | Break duration |
| break_started_at | timestamptz | Yes | - | Break start time |

**Match Status Enum**: `'scheduled' | 'live' | 'completed'`

#### `ball_events`
Granular ball-by-ball event log.

| Column | Type | Nullable | Default | Description |
|--------|------|----------|---------|-------------|
| id | uuid | No | gen_random_uuid() | Primary key |
| match_id | uuid | No | - | Match reference |
| innings | integer | No | - | Innings number |
| over_number | integer | No | - | Over number (0-indexed) |
| ball_number | integer | No | - | Ball in over |
| striker_id | uuid | No | - | Batsman on strike |
| non_striker_id | uuid | No | - | Non-striker batsman |
| bowler_id | uuid | No | - | Current bowler |
| runs | integer | No | 0 | Runs scored off bat |
| extras_type | extras_type | No | 'none' | Type of extra |
| extras_runs | integer | No | 0 | Extra runs |
| is_wicket | boolean | No | false | Wicket taken |
| wicket_type | wicket_type | No | 'none' | Dismissal type |
| wicket_player_id | uuid | Yes | - | Dismissed player |
| fielder_id | uuid | Yes | - | Fielder (for catches) |
| is_legal_delivery | boolean | No | true | Legal ball flag |
| is_boundary_four | boolean | No | false | Four hit |
| is_boundary_six | boolean | No | false | Six hit |
| is_deleted | boolean | No | false | Soft delete flag |
| timestamp | timestamptz | No | now() | Event timestamp |

**Extras Type Enum**: `'none' | 'wide' | 'no_ball' | 'bye' | 'leg_bye' | 'penalty'`

**Wicket Type Enum**: `'none' | 'bowled' | 'caught' | 'lbw' | 'run_out' | 'stumped' | 'hit_wicket' | 'retired' | 'timed_out' | 'obstructing'`

#### `tournaments`
Tournament configuration and settings.

| Column | Type | Nullable | Default | Description |
|--------|------|----------|---------|-------------|
| id | uuid | No | gen_random_uuid() | Primary key |
| name | text | No | - | Tournament name |
| format | tournament_format | No | 'league' | Tournament format |
| status | tournament_status | No | 'draft' | Tournament state |
| overs_per_match | integer | No | 20 | Default overs |
| win_points | integer | No | 2 | Points for win |
| tie_points | integer | No | 1 | Points for tie |
| loss_points | integer | No | 0 | Points for loss |
| no_result_points | integer | No | 1 | Points for no result |
| start_date | timestamptz | Yes | - | Start date |
| end_date | timestamptz | Yes | - | End date |
| venue | text | Yes | - | Default venue |
| description | text | Yes | - | Tournament description |

**Tournament Format Enum**: `'round_robin' | 'knockout' | 'group_knockout' | 'league'`

**Tournament Status Enum**: `'draft' | 'active' | 'completed'`

#### `tournament_teams`
Many-to-many relationship for tournament participants.

| Column | Type | Nullable | Default | Description |
|--------|------|----------|---------|-------------|
| id | uuid | No | gen_random_uuid() | Primary key |
| tournament_id | uuid | No | - | Tournament reference |
| team_id | uuid | No | - | Team reference |
| group_name | text | Yes | - | Group (for group stage) |
| created_at | timestamptz | No | now() | Creation timestamp |

#### `user_roles`
Role-based access control table.

| Column | Type | Nullable | Default | Description |
|--------|------|----------|---------|-------------|
| id | uuid | No | gen_random_uuid() | Primary key |
| user_id | uuid | No | - | Reference to auth.users |
| role | app_role | No | 'user' | User role |
| created_at | timestamptz | No | now() | Creation timestamp |

**App Role Enum**: `'admin' | 'user'`

#### `innings_summary` (VIEW)
Aggregated innings statistics calculated from `ball_events`.

| Column | Type | Description |
|--------|------|-------------|
| match_id | uuid | Match reference |
| innings | integer | Innings number |
| total_runs | bigint | Total runs scored |
| wickets | bigint | Total wickets fallen |
| current_over | integer | Current over number |
| legal_balls | bigint | Legal deliveries bowled |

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

| Role | Permissions |
|------|-------------|
| **admin** | Full access: Create/edit teams, players, matches, tournaments. Score matches. Manage user roles. |
| **user** | View-only: Watch live matches, view scorecards, access points table. |
| **anonymous** | View-only: Same as user, no account required for viewing. |

### Security Functions

```sql
-- Check if user has a specific role
CREATE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

-- Get user's current role
CREATE FUNCTION public.get_user_role(_user_id uuid)
RETURNS app_role
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.user_roles
  WHERE user_id = _user_id LIMIT 1
$$;

-- Auto-assign 'user' role on signup
CREATE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'user');
  RETURN NEW;
END;
$$;
```

### Row Level Security Policies

All tables have RLS enabled with the following patterns:

**Public Read Access** (teams, players, matches, ball_events, tournaments):
```sql
CREATE POLICY "Viewable by everyone" 
ON public.table_name FOR SELECT 
USING (true);
```

**Authenticated Write Access**:
```sql
CREATE POLICY "Authenticated users can insert/update/delete" 
ON public.table_name FOR INSERT/UPDATE/DELETE 
WITH CHECK (true);  -- Further restricted by app logic
```

**Admin-Only Access** (user_roles):
```sql
CREATE POLICY "Admins can manage roles" 
ON public.user_roles FOR ALL 
USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Users can view own role" 
ON public.user_roles FOR SELECT 
USING (auth.uid() = user_id);
```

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

### Subscription Setup

```typescript
// Subscribe to ball_events changes
const channel = supabase
  .channel(`match-${matchId}`)
  .on(
    'postgres_changes',
    {
      event: '*',
      schema: 'public',
      table: 'ball_events',
      filter: `match_id=eq.${matchId}`,
    },
    (payload) => {
      // Update local state
      refetchData();
    }
  )
  .subscribe();
```

### Tables with Realtime Enabled
- `ball_events` - Ball-by-ball updates
- `matches` - Match status changes
- `innings_summary` (via view refresh)

---

## 🤖 AI Insights Engine

### Overview

The AI insights system provides real-time match analysis using the Lovable AI Gateway.

### Edge Function: `cricket-ai-insights`

**Endpoint**: `POST /functions/v1/cricket-ai-insights`

**Request Body**:
```typescript
interface AIInsightRequest {
  match: Match;
  teamA: Team;
  teamB: Team;
  innings1Summary: InningsSummary | null;
  innings2Summary: InningsSummary | null;
  battingTeamInnings1: string;  // Team short name
  battingTeamInnings2: string;  // Team short name
}
```

**Response**:
```typescript
interface AIInsight {
  summary: string;           // Brief match situation
  prediction: string;        // Projected outcome
  winProbability: {
    teamA: number;           // 0-100
    teamB: number;           // 0-100
  };
  keyFactors: string[];      // Key match factors
}
```

### AI Model

Uses `google/gemini-3-flash-preview` via Lovable AI Gateway for:
- Fast response times
- Cricket domain knowledge
- JSON structured output

---

## 👥 User Roles & Views

### Admin/Scorer View (`/admin`)

```
┌─────────────────────────────────────────────────────────────────┐
│  Admin Panel                                                     │
├─────────────────────────────────────────────────────────────────┤
│  ┌──────────┬──────────┬──────────┬──────────┬──────────┐       │
│  │  Teams   │ Players  │ Matches  │Tournament│  Users   │       │
│  └──────────┴──────────┴──────────┴──────────┴──────────┘       │
│                                                                  │
│  Teams Tab:                                                      │
│  • Create/Edit teams                                             │
│  • Upload team logos                                             │
│  • Manage team details                                           │
│                                                                  │
│  Players Tab:                                                    │
│  • Add players to teams                                          │
│  • Set player roles                                              │
│  • Assign jersey numbers                                         │
│                                                                  │
│  Matches Tab:                                                    │
│  • Create new matches                                            │
│  • Score live matches                                            │
│  • View match history                                            │
│                                                                  │
│  Tournaments Tab:                                                │
│  • Create tournaments                                            │
│  • Configure points system                                       │
│  • View standings                                                │
│                                                                  │
│  Users Tab:                                                      │
│  • View all users                                                │
│  • Promote/demote roles                                          │
└─────────────────────────────────────────────────────────────────┘
```

### Scoring Panel

```
┌─────────────────────────────────────────────────────────────────┐
│  Scoring Panel                                                   │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  Current Batsmen Selection:                                      │
│  [Striker ▼]  [Non-Striker ▼]                                   │
│                                                                  │
│  Current Bowler:                                                 │
│  [Select Bowler ▼]                                              │
│                                                                  │
│  Runs:                                                           │
│  [ 0 ] [ 1 ] [ 2 ] [ 3 ] [ 4 ] [ 5 ] [ 6 ]                     │
│                                                                  │
│  Extras:                                                         │
│  [ Wide ] [ No Ball ] [ Bye ] [ Leg Bye ]                       │
│                                                                  │
│  Wicket:                                                         │
│  [ Bowled ] [ Caught ] [ LBW ] [ Run Out ]                      │
│  [ Stumped ] [ Hit Wicket ] [ Retired ]                         │
│                                                                  │
│  Actions:                                                        │
│  [ Record Ball ] [ Undo Last ] [ End Over ] [ End Innings ]     │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### Viewer Page (`/live/:matchId`)

```
┌─────────────────────────────────────────────────────────────────┐
│  Live Score                                                      │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │  TEAM A vs TEAM B                                        │    │
│  │  156/4 (18.2 overs)                                     │    │
│  │  CRR: 8.51  |  Target: 175  |  RRR: 11.40              │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                  │
│  ┌─────────────────────┐  ┌─────────────────────┐               │
│  │  Batsmen            │  │  Bowler             │               │
│  │  Player 1*  45(32)  │  │  Bowler X           │               │
│  │  Player 2   23(18)  │  │  4-0-28-2           │               │
│  └─────────────────────┘  └─────────────────────┘               │
│                                                                  │
│  This Over: 1 . 4 W 2 |                                         │
│                                                                  │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │  AI Insights                                             │    │
│  │  "Team B needs 19 runs from 10 balls..."                │    │
│  │  Win Probability: Team A 65% | Team B 35%               │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### TV Dashboard (`/tv/:matchId`)

Optimized for large screens with:
- Extra-large typography
- High contrast colors
- Minimal UI chrome
- Auto-scaling layouts
- Celebration overlays

---

## 🛤️ Application Routes

| Route | Component | Access | Description |
|-------|-----------|--------|-------------|
| `/` | `Index` | Public | Home page with live matches list |
| `/auth` | `AuthPage` | Public | Login/Signup page |
| `/admin` | `AdminPage` | Admin only | Full management interface |
| `/live/:matchId` | `LiveScorePage` | Public | Real-time viewer page |
| `/tv/:matchId` | `TVDashboard` | Public | Broadcast-optimized view |
| `*` | `NotFound` | Public | 404 error page |

---

## 🧩 Key Components

### Core Components

| Component | Purpose |
|-----------|---------|
| `LiveScoreCard` | Main score display with team info |
| `BatsmenCard` | Current batsmen statistics |
| `BowlerCard` | Current bowler statistics |
| `BallByBall` | Over-by-over ball tracker |
| `ScoringPanel` | Admin scoring interface |
| `AIInsightsCard` | AI analysis display |
| `MatchChartsPanel` | Run rate graphs |
| `PointsTable` | Tournament standings |

### Overlay Components

| Component | Purpose |
|-----------|---------|
| `CelebrationOverlay` | Wicket/boundary animations |
| `BreakOverlay` | Innings break timer |
| `SummaryOverlay` | Match summary display |
| `MatchSummaryModal` | Detailed match report |

### Hooks

| Hook | Purpose |
|------|---------|
| `useAuth` | Authentication state management |
| `useMatch` | Match data fetching and real-time updates |
| `useTournament` | Tournament data management |
| `useCelebrations` | Celebration trigger logic |

---

## ⚡ Edge Functions

### cricket-ai-insights

**Location**: `supabase/functions/cricket-ai-insights/index.ts`

**Purpose**: Generate AI-powered match analysis

**Flow**:
```
Request → Validate → Build Prompt → AI Gateway → Parse Response → Return JSON
```

**Environment Variables**:
- `LOVABLE_API_KEY` - Lovable AI Gateway key (auto-configured)

**Rate Limiting**: 429 responses handled with graceful degradation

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
cd cricketscore

# Install dependencies
npm install

# Start development server
npm run dev
```

### Available Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Start Vite dev server |
| `npm run build` | Build for production |
| `npm run preview` | Preview production build |
| `npm run lint` | Run ESLint |
| `npm run test` | Run Vitest tests |

---

## 🔑 Environment Variables

The following variables are auto-configured by Lovable Cloud:

| Variable | Description |
|----------|-------------|
| `VITE_SUPABASE_URL` | Supabase project URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Supabase anon key |
| `VITE_SUPABASE_PROJECT_ID` | Project identifier |

### Edge Function Secrets

| Secret | Description |
|--------|-------------|
| `LOVABLE_API_KEY` | AI Gateway authentication |
| `SUPABASE_URL` | Backend URL |
| `SUPABASE_ANON_KEY` | Anonymous access key |
| `SUPABASE_SERVICE_ROLE_KEY` | Admin access (server-side only) |

---

## 🌐 Deployment

### Lovable Cloud (Recommended)

1. Open Lovable editor
2. Click **Share** → **Publish**
3. Your app is live!

### Custom Domain

1. Navigate to **Project** → **Settings** → **Domains**
2. Click **Connect Domain**
3. Follow DNS configuration instructions

---

## 📊 Performance Considerations

### Database Optimization

- **Indexes**: Added on frequently queried columns
- **Views**: `innings_summary` aggregates data efficiently
- **Soft Deletes**: `is_deleted` flag for undo functionality

### Client Optimization

- **React Query Caching**: Minimizes redundant fetches
- **Lazy Loading**: Routes loaded on demand
- **Memoization**: Expensive calculations cached

### Real-Time Optimization

- **Filtered Subscriptions**: Only relevant match events
- **Debounced Updates**: Prevents render thrashing
- **Polling Fallback**: Ensures consistency

---

## 🔒 Security Best Practices

1. **Never store roles in localStorage** - Always fetch from database
2. **Use SECURITY DEFINER functions** - Prevents RLS recursion
3. **Validate on server** - Edge functions validate all inputs
4. **Rate limiting** - AI endpoints handle 429 responses
5. **Input sanitization** - Zod validation on forms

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

**Built with ❤️ using [Lovable](https://lovable.dev)**

</div>
