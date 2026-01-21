import { useEffect, useState } from 'react';
import { useMatch } from '@/hooks/useMatch';
import { LiveScoreCard } from '@/components/LiveScoreCard';
import { BallByBall } from '@/components/BallByBall';
import { BatsmenCard } from '@/components/BatsmenCard';
import { BowlerCard } from '@/components/BowlerCard';
import { AIInsightsCard } from '@/components/AIInsightsCard';
import { Loader2 } from 'lucide-react';

interface TVDashboardProps {
  matchId: string;
}

export default function TVDashboard({ matchId }: TVDashboardProps) {
  const [currentTime, setCurrentTime] = useState(new Date());

  const {
    match,
    teamA,
    teamB,
    loading,
    error,
    getInningsSummary,
    getBatsmanStats,
    getBowlerStats,
    getRecentBalls,
    getRunRate,
    getCurrentBatsmen,
    getCurrentBowler,
  } = useMatch(matchId);

  // Update clock every second
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div className="tv-mode flex items-center justify-center">
        <Loader2 className="w-24 h-24 animate-spin text-primary" />
      </div>
    );
  }

  if (error || !match || !teamA || !teamB) {
    return (
      <div className="tv-mode flex items-center justify-center">
        <div className="text-center">
          <h1 className="font-display text-4xl font-bold text-destructive mb-4">
            Match Not Found
          </h1>
          <p className="text-muted-foreground text-2xl">{error || 'Unable to load match data'}</p>
        </div>
      </div>
    );
  }

  const currentInnings = match.current_innings;
  const innings1Summary = getInningsSummary(1);
  const innings2Summary = currentInnings === 2 ? getInningsSummary(2) : undefined;
  const runRate = getRunRate(currentInnings);
  const batsmen = getBatsmanStats(currentInnings);
  const bowlers = getBowlerStats(currentInnings);
  const recentBalls = getRecentBalls(currentInnings);
  const [striker] = getCurrentBatsmen(currentInnings);
  const currentBowler = getCurrentBowler(currentInnings);

  return (
    <div className="tv-mode p-8">
      {/* Top Bar - Branding & Time */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-4">
          <h1 className="font-display text-4xl font-bold gradient-text-primary">
            CricketScore
          </h1>
          {match.status === 'live' && (
            <div className="live-indicator">
              <span className="font-display font-bold text-live text-2xl">LIVE</span>
            </div>
          )}
        </div>

        <div className="font-display text-3xl text-muted-foreground">
          {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-12 gap-6 h-[calc(100vh-180px)]">
        {/* Score Card - Takes most space */}
        <div className="col-span-8">
          <LiveScoreCard
            match={match}
            teamA={teamA}
            teamB={teamB}
            innings1Summary={innings1Summary}
            innings2Summary={innings2Summary}
            runRate={runRate}
            variant="tv"
          />
        </div>

        {/* Right Panel */}
        <div className="col-span-4 space-y-6 overflow-hidden">
          <BatsmenCard
            batsmen={batsmen}
            currentStriker={striker}
            variant="tv"
          />
          <BowlerCard
            bowlers={bowlers}
            currentBowler={currentBowler}
            variant="tv"
          />
        </div>

        {/* Bottom Panel - Ball by Ball & AI */}
        <div className="col-span-6">
          <BallByBall balls={recentBalls} variant="tv" />
        </div>

        <div className="col-span-6">
          <AIInsightsCard
            match={match}
            teamA={teamA}
            teamB={teamB}
            innings1Summary={innings1Summary}
            innings2Summary={innings2Summary}
            variant="tv"
          />
        </div>
      </div>

      {/* Match Info Footer */}
      <div className="absolute bottom-4 left-8 right-8 flex justify-between text-muted-foreground text-lg">
        <span>{match.venue}</span>
        <span className="font-display">
          {teamA.name} vs {teamB.name} • {match.total_overs} Overs
        </span>
      </div>
    </div>
  );
}
