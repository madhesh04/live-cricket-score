export type TournamentFormat = 'round_robin' | 'knockout' | 'group_knockout' | 'league';
export type TournamentStatus = 'draft' | 'active' | 'completed';

export interface Tournament {
  id: string;
  name: string;
  format: TournamentFormat;
  status: TournamentStatus;
  overs_per_match: number;
  win_points: number;
  tie_points: number;
  loss_points: number;
  no_result_points: number;
  start_date?: string;
  end_date?: string;
  venue?: string;
  description?: string;
  created_at: string;
  updated_at: string;
}

export interface TournamentTeam {
  id: string;
  tournament_id: string;
  team_id: string;
  group_name?: string;
  created_at: string;
}

export interface TeamStanding {
  team_id: string;
  team_name: string;
  team_short_name: string;
  played: number;
  won: number;
  lost: number;
  tied: number;
  no_result: number;
  points: number;
  runs_scored: number;
  overs_faced: number;
  runs_conceded: number;
  overs_bowled: number;
  nrr: number; // Net Run Rate
  group_name?: string;
}
