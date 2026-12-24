export type PlayerRole = "batsman" | "bowler" | "all_rounder" | "wicket_keeper";
export type MatchStatus = "scheduled" | "live" | "completed";
export type MatchResult = "won" | "tied" | "super_over" | "no_result" | null;
export type ExtrasType =
  | "none"
  | "wide"
  | "no_ball"
  | "bye"
  | "leg_bye"
  | "penalty";
export type WicketType =
  | "none"
  | "bowled"
  | "caught"
  | "lbw"
  | "run_out"
  | "stumped"
  | "hit_wicket"
  | "retired"
  | "timed_out"
  | "obstructing";

export interface Team {
  id: string;
  name: string;
  short_name: string;
  logo_url?: string;
  created_at: string;
  updated_at: string;
}

export interface Player {
  id: string;
  name: string;
  role: PlayerRole;
  team_id: string;
  jersey_number?: number;
  created_at: string;
  updated_at: string;
}

export interface Match {
  id: string;
  team_a_id: string;
  team_b_id: string;
  total_overs: number;
  status: MatchStatus;
  toss_winner_id?: string;
  toss_decision?: "bat" | "bowl";
  current_innings: number;
  venue?: string;
  match_date?: string;
  created_at: string;
  updated_at: string;
  team_a?: Team;
  team_b?: Team;
  result?: MatchResult;
  winner_team_id?: string;
  team_a_wicket_limit?: number | null;
  team_b_wicket_limit?: number | null;
  is_super_over?: boolean;
  parent_match_id?: string;
  tournament_id?: string;
  show_summary_on_live?: boolean;
  is_break_active?: boolean;
  break_audio_enabled?: boolean;
  break_duration_seconds?: number;
  break_started_at?: string;
  crowd_audio_enabled?: boolean;
  crowd_audio_started_at?: string;
}

export interface BallEvent {
  id: string;
  match_id: string;
  innings: number;
  over_number: number;
  ball_number: number;
  striker_id: string;
  non_striker_id: string;
  bowler_id: string;
  runs: number;
  extras_type: ExtrasType;
  extras_runs: number;
  is_wicket: boolean;
  wicket_type: WicketType;
  wicket_player_id?: string;
  fielder_id?: string;
  is_legal_delivery: boolean;
  is_boundary_four: boolean;
  is_boundary_six: boolean;
  timestamp: string;
  is_deleted: boolean;
  created_at: string;
}

export interface InningsSummary {
  match_id: string;
  innings: number;
  total_runs: number;
  wickets: number;
  current_over: number;
  legal_balls: number;
}

export interface BatsmanStats {
  player_id: string;
  player_name: string;
  runs: number;
  balls_faced: number;
  fours: number;
  sixes: number;
  strike_rate: number;
  is_out: boolean;
}

export interface BowlerStats {
  player_id: string;
  player_name: string;
  overs: number;
  balls: number;
  runs_conceded: number;
  wickets: number;
  economy: number;
  maidens: number;
}

export interface MatchContext {
  match: Match;
  battingTeam: Team;
  bowlingTeam: Team;
  currentScore: InningsSummary;
  batsmen: BatsmanStats[];
  bowlers: BowlerStats[];
  recentBalls: BallEvent[];
  requiredRunRate?: number;
  projectedScore?: number;
}

export interface AIInsight {
  summary: string;
  prediction: string;
  winProbability: {
    teamA: number;
    teamB: number;
  };
  keyFactors: string[];
}
