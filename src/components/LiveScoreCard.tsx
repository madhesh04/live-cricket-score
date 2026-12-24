import { useMemo } from 'react';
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

  const isTv = variant === 'tv';

  const matchDateDisplay = match.match_date
    ? format(new Date(match.match_date), 'dd MMM yyyy, h:mm a')
    : null;
  const small = isTv ? 'text-2xl' : 'text-sm';

  return (
    <div className={isTv ? 'score-card-tv scoreboard flex h-full flex-col justify-between gap-3' : 'score-card scoreboard space-y-3'}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className={`truncate font-display font-semibold leading-snug ${isTv ? 'text-6xl' : 'text-3xl'}`}>
          {battingTeam.name}
        </h2>
        {match.status === 'live' && (
          <span className={`live-indicator font-semibold text-live ${small}`}>Live</span>
        )}
        {match.status === 'completed' && (
          <span className={`font-semibold text-muted-foreground ${small}`}>Finished</span>
        )}
      </div>

      <div className="flex flex-wrap items-end justify-between gap-x-4">
        <div className={isTv ? 'score-display-tv' : 'score-display'}>
          {currentSummary?.total_runs || 0}/{currentSummary?.wickets || 0}
        </div>
        <div className={`overs-display text-muted-foreground ${isTv ? '!text-5xl' : ''}`}>
          {oversDisplay} of {totalOversDisplay} overs
        </div>
      </div>

      {targetInfo && targetInfo.required > 0 && match.status === 'live' && (
        <p className={`font-display font-semibold text-primary ${isTv ? 'text-5xl' : 'text-2xl'}`}>
          Need {targetInfo.required} from {targetInfo.ballsRemaining} balls
        </p>
      )}

      <div className={`flex flex-wrap gap-2 ${isTv ? '[&>*]:text-3xl' : ''}`}>
        <span className="run-rate-badge">Run rate {runRate.toFixed(2)}</span>
        {targetInfo && (
          <>
            <span className="run-rate-badge">Target {targetInfo.target}</span>
            <span className="run-rate-badge">Required rate {targetInfo.rrr.toFixed(2)}</span>
          </>
        )}
      </div>

      {previousSummary && (
        <p className={`border-t border-border pt-2 ${isTv ? 'text-3xl' : 'text-base'}`}>
          <span className="text-muted-foreground">{bowlingTeam.name} scored </span>
          <span className="font-display font-bold">
            {previousSummary.total_runs}/{previousSummary.wickets}
          </span>
        </p>
      )}

      <div className={`text-muted-foreground ${isTv ? 'text-xl' : 'text-sm'}`}>
        {match.toss_winner_id && match.toss_decision && (
          <p>
            {tossWinner.name} won the toss and chose to {match.toss_decision}.
          </p>
        )}
        <p>{[match.venue, matchDateDisplay].filter(Boolean).join(', ')}</p>
      </div>
    </div>
  );
}
