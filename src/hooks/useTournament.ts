import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { calculateNRR } from '@/lib/nrr';
import type { Tournament, TournamentTeam, TeamStanding } from '@/types/tournament';
import type { Team, Match, BallEvent } from '@/types/cricket';

export function useTournament(tournamentId: string | null) {
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [tournamentTeams, setTournamentTeams] = useState<TournamentTeam[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchTournament = useCallback(async () => {
    if (!tournamentId) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      // Fetch tournament
      const { data: tournamentData, error: tournamentError } = await supabase
        .from('tournaments')
        .select('*')
        .eq('id', tournamentId)
        .single();

      if (tournamentError) throw tournamentError;
      setTournament(tournamentData as Tournament);

      // Fetch tournament teams
      const { data: ttData } = await supabase
        .from('tournament_teams')
        .select('*')
        .eq('tournament_id', tournamentId);

      setTournamentTeams((ttData || []) as TournamentTeam[]);

      if (ttData && ttData.length > 0) {
        const teamIds = ttData.map(t => t.team_id);
        
        // Fetch teams
        const { data: teamsData } = await supabase
          .from('teams')
          .select('*')
          .in('id', teamIds);

        setTeams((teamsData || []) as Team[]);

        // Fetch matches for this tournament
        const { data: matchesData } = await supabase
          .from('matches')
          .select('*')
          .eq('tournament_id', tournamentId)
          .order('match_date', { ascending: true });

        setMatches((matchesData || []) as Match[]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch tournament');
    } finally {
      setLoading(false);
    }
  }, [tournamentId]);

  useEffect(() => {
    fetchTournament();
  }, [fetchTournament]);

  // Calculate standings with NRR
  const getStandings = useCallback(async (): Promise<TeamStanding[]> => {
    if (!tournament || teams.length === 0) return [];

    const completedMatches = matches.filter(m => m.status === 'completed' && !m.is_super_over);
    
    // Initialize standings
    const standingsMap = new Map<string, TeamStanding>();
    
    teams.forEach(team => {
      const tt = tournamentTeams.find(t => t.team_id === team.id);
      standingsMap.set(team.id, {
        team_id: team.id,
        team_name: team.name,
        team_short_name: team.short_name,
        played: 0,
        won: 0,
        lost: 0,
        tied: 0,
        no_result: 0,
        points: 0,
        runs_scored: 0,
        overs_faced: 0,
        runs_conceded: 0,
        overs_bowled: 0,
        nrr: 0,
        group_name: tt?.group_name,
      });
    });

    // Process each completed match
    for (const match of completedMatches) {
      const teamAStanding = standingsMap.get(match.team_a_id);
      const teamBStanding = standingsMap.get(match.team_b_id);

      if (!teamAStanding || !teamBStanding) continue;

      // Fetch ball events for this match
      const { data: ballEvents } = await supabase
        .from('ball_events')
        .select('*')
        .eq('match_id', match.id)
        .eq('is_deleted', false);

      if (!ballEvents) continue;

      // Determine which team batted first
      const battingFirstId = match.toss_decision === 'bat' 
        ? match.toss_winner_id 
        : (match.toss_winner_id === match.team_a_id ? match.team_b_id : match.team_a_id);
      
      const battingSecondId = battingFirstId === match.team_a_id ? match.team_b_id : match.team_a_id;

      // Calculate innings data
      const innings1Balls = (ballEvents as BallEvent[]).filter(b => b.innings === 1);
      const innings2Balls = (ballEvents as BallEvent[]).filter(b => b.innings === 2);

      const innings1Runs = innings1Balls.reduce((sum, b) => sum + b.runs + b.extras_runs, 0);
      const innings1LegalBalls = innings1Balls.filter(b => b.is_legal_delivery).length;
      const innings1Wickets = innings1Balls.filter(b => b.is_wicket).length;

      const innings2Runs = innings2Balls.reduce((sum, b) => sum + b.runs + b.extras_runs, 0);
      const innings2LegalBalls = innings2Balls.filter(b => b.is_legal_delivery).length;
      const innings2Wickets = innings2Balls.filter(b => b.is_wicket).length;

      // For NRR: If team is all out or match completed, use full overs
      const maxBalls = match.total_overs * 6;
      const team1OversFaced = innings1Wickets >= 10 ? maxBalls : innings1LegalBalls;
      const team2OversFaced = innings2Wickets >= 10 ? maxBalls : innings2LegalBalls;

      // Update standings for batting first team
      const battingFirstStanding = standingsMap.get(battingFirstId!);
      const battingSecondStanding = standingsMap.get(battingSecondId!);

      if (battingFirstStanding && battingSecondStanding) {
        battingFirstStanding.played++;
        battingFirstStanding.runs_scored += innings1Runs;
        battingFirstStanding.overs_faced += team1OversFaced;
        battingFirstStanding.runs_conceded += innings2Runs;
        battingFirstStanding.overs_bowled += team2OversFaced;

        battingSecondStanding.played++;
        battingSecondStanding.runs_scored += innings2Runs;
        battingSecondStanding.overs_faced += team2OversFaced;
        battingSecondStanding.runs_conceded += innings1Runs;
        battingSecondStanding.overs_bowled += team1OversFaced;

        // Update points based on result
        if (match.result === 'won' && match.winner_team_id) {
          if (match.winner_team_id === battingFirstId) {
            battingFirstStanding.won++;
            battingFirstStanding.points += tournament.win_points;
            battingSecondStanding.lost++;
            battingSecondStanding.points += tournament.loss_points;
          } else {
            battingSecondStanding.won++;
            battingSecondStanding.points += tournament.win_points;
            battingFirstStanding.lost++;
            battingFirstStanding.points += tournament.loss_points;
          }
        } else if (match.result === 'tied' || match.result === 'super_over') {
          battingFirstStanding.tied++;
          battingFirstStanding.points += tournament.tie_points;
          battingSecondStanding.tied++;
          battingSecondStanding.points += tournament.tie_points;
        } else if (match.result === 'no_result') {
          battingFirstStanding.no_result++;
          battingFirstStanding.points += tournament.no_result_points;
          battingSecondStanding.no_result++;
          battingSecondStanding.points += tournament.no_result_points;
        }
      }
    }

    // Calculate NRR for each team
    standingsMap.forEach(standing => {
      standing.nrr = calculateNRR(
        standing.runs_scored,
        standing.overs_faced,
        standing.runs_conceded,
        standing.overs_bowled,
        true
      );
    });

    // Sort by points, then NRR
    return Array.from(standingsMap.values()).sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      return b.nrr - a.nrr;
    });
  }, [tournament, teams, matches, tournamentTeams]);

  return {
    tournament,
    tournamentTeams,
    teams,
    matches,
    loading,
    error,
    refetch: fetchTournament,
    getStandings,
  };
}
