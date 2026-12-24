import { useState, useEffect, useCallback, useRef } from 'react';
import { pollDelay } from '@/lib/polling';
import { bowlerRunsConceded, compareDeliveries, isBowlerWicket, nextBatsmen } from '@/lib/scoring';
import { supabase } from '@/integrations/supabase/client';
import type { Match, Team, BallEvent, InningsSummary, BatsmanStats, BowlerStats, Player } from '@/types/cricket';

export function useMatch(matchId: string | null) {
  const [match, setMatch] = useState<Match | null>(null);
  const [teamA, setTeamA] = useState<Team | null>(null);
  const [teamB, setTeamB] = useState<Team | null>(null);
  const [ballEvents, setBallEvents] = useState<BallEvent[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hasLoaded, setHasLoaded] = useState(false);
  // Polling, realtime and manual refetches overlap; never apply an older reply over a newer one.
  const requestSeq = useRef(0);
  const appliedSeq = useRef(0);
  const [liveConnected, setLiveConnected] = useState(false);

  const fetchMatch = useCallback(async () => {
    if (!matchId) {
      setLoading(false);
      return true;
    }

    const seq = ++requestSeq.current;

    // Only show blocking spinner on the very first load
    const isInitialLoad = !hasLoaded;
    if (isInitialLoad) setLoading(true);

    try {
      // Fetch match first to get team IDs
      const { data: matchData, error: matchError } = await supabase
        .from('matches')
        .select('*')
        .eq('id', matchId)
        .single();

      if (matchError) throw matchError;

      // Fetch everything before applying anything, so a slow reply cannot overwrite a newer one
      const [teamsResult, ballResult, playersResult] = await Promise.all([
        supabase
          .from('teams')
          .select('*')
          .in('id', [matchData.team_a_id, matchData.team_b_id]),
        supabase
          .from('ball_events')
          .select('*')
          .eq('match_id', matchId)
          .eq('is_deleted', false)
          .order('innings', { ascending: true })
          .order('over_number', { ascending: true })
          .order('ball_number', { ascending: true }),
        supabase
          .from('players')
          .select('*')
          .in('team_id', [matchData.team_a_id, matchData.team_b_id]),
      ]);

      if (ballResult.error) throw ballResult.error;
      if (seq < appliedSeq.current) return true;
      appliedSeq.current = seq;
      setMatch(matchData as Match);

      if (teamsResult.data) {
        const teamAData = teamsResult.data.find(t => t.id === matchData.team_a_id);
        const teamBData = teamsResult.data.find(t => t.id === matchData.team_b_id);
        setTeamA(teamAData as Team);
        setTeamB(teamBData as Team);

      }

      if (playersResult.data) {
        setPlayers(playersResult.data as Player[]);
      }

      setBallEvents(((ballResult.data || []) as BallEvent[]).sort(compareDeliveries));
      setHasLoaded(true);
      setError(null);
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch match');
      return false;
    } finally {
      if (isInitialLoad) setLoading(false);
    }
  }, [matchId, hasLoaded]);

  useEffect(() => {
    fetchMatch();
  }, [fetchMatch]);

  // Real-time subscription
  useEffect(() => {
    if (!matchId) return;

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
        () => {
          fetchMatch();
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'matches',
          filter: `id=eq.${matchId}`,
        },
        () => {
          fetchMatch();
        }
      )
      .subscribe((status) => {
        const connected = status === 'SUBSCRIBED';
        setLiveConnected(connected);
        // Catch anything that changed while we were not listening.
        if (connected) fetchMatch();
      });

    return () => {
      setLiveConnected(false);
      supabase.removeChannel(channel);
    };
  }, [matchId, fetchMatch]);

  // Fallback polling, in case live updates are unavailable or miss a change.
  useEffect(() => {
    if (!matchId) return;

    let interval: ReturnType<typeof setInterval> | undefined;
    const schedule = () => {
      clearInterval(interval);
      const delay = pollDelay(liveConnected, document.hidden);
      if (delay !== null) interval = setInterval(fetchMatch, delay);
    };
    const onVisibilityChange = () => {
      if (!document.hidden) fetchMatch();
      schedule();
    };

    schedule();
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [matchId, fetchMatch, liveConnected]);

  const getInningsSummary = useCallback((innings: number): InningsSummary => {
    const inningsBalls = ballEvents.filter(b => b.innings === innings && !b.is_deleted);
    const totalRuns = inningsBalls.reduce((sum, b) => sum + b.runs + b.extras_runs, 0);
    const wickets = inningsBalls.filter(b => b.is_wicket).length;
    const legalBalls = inningsBalls.filter(b => b.is_legal_delivery).length;
    const currentOver = Math.floor(legalBalls / 6);

    return {
      match_id: matchId || '',
      innings,
      total_runs: totalRuns,
      wickets,
      current_over: currentOver,
      legal_balls: legalBalls,
    };
  }, [ballEvents, matchId]);

  const getBatsmanStats = useCallback((innings: number): BatsmanStats[] => {
    const inningsBalls = ballEvents.filter(b => b.innings === innings && !b.is_deleted);
    const batsmanMap = new Map<string, BatsmanStats>();

    inningsBalls.forEach(ball => {
      const strikerId = ball.striker_id;
      const player = players.find(p => p.id === strikerId);
      
      if (!batsmanMap.has(strikerId)) {
        batsmanMap.set(strikerId, {
          player_id: strikerId,
          player_name: player?.name || 'Unknown',
          runs: 0,
          balls_faced: 0,
          fours: 0,
          sixes: 0,
          strike_rate: 0,
          is_out: false,
        });
      }

      const stats = batsmanMap.get(strikerId)!;
      
      if (ball.is_legal_delivery || ball.extras_type === 'no_ball') {
        stats.balls_faced++;
      }
      
      stats.runs += ball.runs;
      if (ball.is_boundary_four) stats.fours++;
      if (ball.is_boundary_six) stats.sixes++;
      
      if (ball.is_wicket && ball.wicket_player_id === strikerId) {
        stats.is_out = true;
      }

      stats.strike_rate = stats.balls_faced > 0 
        ? (stats.runs / stats.balls_faced) * 100 
        : 0;
    });

    return Array.from(batsmanMap.values())
      .sort((a, b) => b.runs - a.runs);
  }, [ballEvents, players]);

  const getBowlerStats = useCallback((innings: number): BowlerStats[] => {
    const inningsBalls = ballEvents.filter(b => b.innings === innings && !b.is_deleted);
    const bowlerMap = new Map<string, BowlerStats>();

    inningsBalls.forEach(ball => {
      const bowlerId = ball.bowler_id;
      const player = players.find(p => p.id === bowlerId);
      
      if (!bowlerMap.has(bowlerId)) {
        bowlerMap.set(bowlerId, {
          player_id: bowlerId,
          player_name: player?.name || 'Unknown',
          overs: 0,
          balls: 0,
          runs_conceded: 0,
          wickets: 0,
          economy: 0,
          maidens: 0,
        });
      }

      const stats = bowlerMap.get(bowlerId)!;
      
      if (ball.is_legal_delivery) {
        stats.balls++;
        stats.overs = Math.floor(stats.balls / 6);
      }
      
      stats.runs_conceded += bowlerRunsConceded(ball);
      if (isBowlerWicket(ball)) {
        stats.wickets++;
      }

      const oversDecimal = stats.balls / 6;
      stats.economy = oversDecimal > 0 
        ? stats.runs_conceded / oversDecimal 
        : 0;
    });

    return Array.from(bowlerMap.values())
      .sort((a, b) => b.wickets - a.wickets || a.economy - b.economy);
  }, [ballEvents, players]);

  const getRecentBalls = useCallback((innings: number, count: number = 12): BallEvent[] => {
    return ballEvents
      .filter(b => b.innings === innings && !b.is_deleted)
      .slice(-count);
  }, [ballEvents]);

  const getRunRate = useCallback((innings: number): number => {
    const summary = getInningsSummary(innings);
    const overs = summary.legal_balls / 6;
    return overs > 0 ? summary.total_runs / overs : 0;
  }, [getInningsSummary]);

  const getCurrentBatsmen = useCallback((innings: number): [string | null, string | null] => {
    const inningsBalls = ballEvents.filter(b => b.innings === innings && !b.is_deleted);
    if (inningsBalls.length === 0) return [null, null];

    const lastBall = inningsBalls[inningsBalls.length - 1];

    // Dismissed batsmen in this innings
    const outBatsmen = new Set(
      inningsBalls.filter(b => b.is_wicket && b.wicket_player_id).map(b => b.wicket_player_id)
    );

    const [striker, nonStriker] = nextBatsmen(lastBall);

    // If a batsman was dismissed on the last ball, we still show them until
    // the next ball is recorded with the replacement. This ensures we always
    // display two names (the viewer doesn't see an empty slot mid-over).
    // The new batsman will appear as soon as the scorer submits the next delivery.

    return [striker, nonStriker];
  }, [ballEvents]);

  const getCurrentBowler = useCallback((innings: number): string | null => {
    const inningsBalls = ballEvents.filter(b => b.innings === innings && !b.is_deleted);
    if (inningsBalls.length === 0) return null;
    return inningsBalls[inningsBalls.length - 1].bowler_id;
  }, [ballEvents]);

  return {
    match,
    teamA,
    teamB,
    ballEvents,
    players,
    loading,
    error,
    refetch: fetchMatch,
    getInningsSummary,
    getBatsmanStats,
    getBowlerStats,
    getRecentBalls,
    getRunRate,
    getCurrentBatsmen,
    getCurrentBowler,
  };
}
