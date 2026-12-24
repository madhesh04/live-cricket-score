import { useMemo } from 'react';
import { formatNRR, getNRRColorClass, calculateNRR } from '@/lib/nrr';
import { Calendar, MapPin, Trophy, Coins } from 'lucide-react';
import { format } from 'date-fns';
import type { Match, Team, InningsSummary } from '@/types/cricket';

interface LiveScoreCardProps {
  match: Match;
  teamA: Team;
  teamB: Team;
  innings1Summary: InningsSummary;
  innings2Summary?: InningsSummary;
  runRate: number;
  variant?: 'default' | 'tv';
}

export function LiveScoreCard({
  match,
  teamA,
  teamB,
  innings1Summary,
  innings2Summary,
  runRate,
  variant = 'default',
}: LiveScoreCardProps) {
  const battingTeam = useMemo(() => {
    if (match.current_innings === 1) {
      return match.toss_decision === 'bat' 
        ? (match.toss_winner_id === teamA.id ? teamA : teamB)
        : (match.toss_winner_id === teamA.id ? teamB : teamA);
    }
    return match.toss_decision === 'bat' 
      ? (match.toss_winner_id === teamA.id ? teamB : teamA)
      : (match.toss_winner_id === teamA.id ? teamA : teamB);
  }, [match, teamA, teamB]);

  const bowlingTeam = useMemo(() => {
    return battingTeam.id === teamA.id ? teamB : teamA;
  }, [battingTeam, teamA, teamB]);

  const tossWinner = useMemo(() => {
    return match.toss_winner_id === teamA.id ? teamA : teamB;
  }, [match.toss_winner_id, teamA, teamB]);

  const currentSummary = match.current_innings === 1 ? innings1Summary : innings2Summary;
  const previousSummary = match.current_innings === 2 ? innings1Summary : null;

  const completedOvers = currentSummary ? Math.floor(currentSummary.legal_balls / 6) : 0;
  const ballsInOver = currentSummary ? currentSummary.legal_balls % 6 : 0;
  const oversDisplay = `${completedOvers}.${ballsInOver}`;
  const totalOversDisplay = match.total_overs;

  const targetInfo = useMemo(() => {
    if (match.current_innings === 2 && previousSummary) {
      const target = previousSummary.total_runs + 1;
      const required = target - (currentSummary?.total_runs || 0);
      const ballsRemaining = (match.total_overs * 6) - (currentSummary?.legal_balls || 0);
      const rrr = ballsRemaining > 0 ? (required / (ballsRemaining / 6)) : 0;
      return { target, required, ballsRemaining, rrr };
    }
    return null;
  }, [match, previousSummary, currentSummary]);

  // Calculate live NRR for the batting team in current match
  const liveNRR = useMemo(() => {
    if (!currentSummary) return null;
    
    const runsScored = currentSummary.total_runs;
    const ballsFaced = currentSummary.legal_balls;
    
    if (match.current_innings === 1) {
      // In 1st innings, we don't have conceded runs yet, show projected NRR
      return null;
    }
    
    if (previousSummary) {
      // 2nd innings: calculate NRR
      const runsConceded = previousSummary.total_runs;
      const ballsBowled = previousSummary.legal_balls;
      
      return calculateNRR(runsScored, ballsFaced, runsConceded, ballsBowled, true);
    }
    
    return null;
  }, [currentSummary, previousSummary, match.current_innings]);

  const isTv = variant === 'tv';

  // Format match date
  const matchDateDisplay = match.match_date 
    ? format(new Date(match.match_date), 'dd MMM yyyy, h:mm a')
    : null;

  return (
    <div className={isTv ? 'score-card-tv' : 'score-card'}>
      {/* Match Info Banner */}
      <div className={`flex flex-wrap gap-x-4 gap-y-2 pb-3 mb-3 border-b border-border ${isTv ? 'text-lg' : 'text-xs'}`}>
        {/* Live Badge or Status */}
        {match.status === 'live' && (
          <div className="live-indicator">
            <span className={`font-display font-bold text-live ${isTv ? 'text-xl' : 'text-xs'}`}>
              LIVE
            </span>
          </div>
        )}
        {match.status === 'completed' && (
          <span className={`font-display font-bold text-muted-foreground ${isTv ? 'text-xl' : 'text-xs'}`}>
            COMPLETED
          </span>
        )}

        {/* Match Format */}
        <div className="flex items-center gap-1 text-muted-foreground">
          <Trophy className={isTv ? 'w-5 h-5' : 'w-3.5 h-3.5'} />
          <span>T{match.total_overs}</span>
        </div>

        {/* Match Date */}
        {matchDateDisplay && (
          <div className="flex items-center gap-1 text-muted-foreground">
            <Calendar className={isTv ? 'w-5 h-5' : 'w-3.5 h-3.5'} />
            <span>{matchDateDisplay}</span>
          </div>
        )}

        {/* Venue */}
        {match.venue && (
          <div className="flex items-center gap-1 text-muted-foreground">
            <MapPin className={isTv ? 'w-5 h-5' : 'w-3.5 h-3.5'} />
            <span>{match.venue}</span>
          </div>
        )}

        {/* Toss Info */}
        {match.toss_winner_id && match.toss_decision && (
          <div className="flex items-center gap-1 text-muted-foreground">
            <Coins className={isTv ? 'w-5 h-5' : 'w-3.5 h-3.5'} />
            <span>
              <span className="text-foreground font-medium">{tossWinner.short_name}</span>
              {' '}won toss, elected to {match.toss_decision}
            </span>
          </div>
        )}
      </div>

      {/* Team & Score */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <div className={`team-logo ${isTv ? 'w-24 h-24' : 'w-16 h-16'}`}>
            <span className={`font-display font-bold ${isTv ? 'text-3xl' : 'text-xl'}`}>
              {battingTeam.short_name.substring(0, 2)}
            </span>
          </div>
          <div>
            <h2 className={`font-display font-bold ${isTv ? 'text-4xl' : 'text-2xl'}`}>
              {battingTeam.short_name}
            </h2>
            <p className={`text-muted-foreground ${isTv ? 'text-xl' : 'text-sm'}`}>
              Innings {match.current_innings}
            </p>
          </div>
        </div>

        {/* Score Display */}
        <div className="text-right">
          <div className={isTv ? 'score-display-tv' : 'score-display'}>
            <span className="text-foreground">{currentSummary?.total_runs || 0}</span>
            <span className="text-muted-foreground">/</span>
            <span className="text-muted-foreground">{currentSummary?.wickets || 0}</span>
          </div>
          <div className={`overs-display text-muted-foreground`}>
            ({oversDisplay} / {totalOversDisplay}) Overs
          </div>
        </div>
      </div>

      {/* Run Rate & Target */}
      <div className={`flex gap-4 flex-wrap ${isTv ? 'text-xl' : 'text-sm'}`}>
        <div className="run-rate-badge">
          CRR: {runRate.toFixed(2)}
        </div>
        
        {targetInfo && (
          <>
            <div className="run-rate-badge">
              Target: {targetInfo.target}
            </div>
            <div className="run-rate-badge">
              Need {targetInfo.required} from {targetInfo.ballsRemaining} balls
            </div>
            <div className="run-rate-badge">
              RRR: {targetInfo.rrr.toFixed(2)}
            </div>
          </>
        )}

        {/* Live NRR for 2nd innings */}
        {liveNRR !== null && (
          <div className={`run-rate-badge ${getNRRColorClass(liveNRR)}`}>
            NRR: {formatNRR(liveNRR)}
          </div>
        )}
      </div>

      {/* Previous Innings (if 2nd innings) */}
      {previousSummary && (
        <div className={`mt-4 pt-4 border-t border-border ${isTv ? 'text-xl' : 'text-sm'}`}>
          <span className="text-muted-foreground">
            {bowlingTeam.short_name}: {' '}
          </span>
          <span className="font-display font-bold">
            {previousSummary.total_runs}/{previousSummary.wickets}
          </span>
          <span className="text-muted-foreground">
            {' '}({Math.floor(previousSummary.legal_balls / 6)}.{previousSummary.legal_balls % 6})
          </span>
        </div>
      )}
    </div>
  );
}
