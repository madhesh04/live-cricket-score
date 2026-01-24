import { useEffect, useState } from "react";
import { useMatch } from "@/hooks/useMatch";
import { useCelebrations } from "@/hooks/useCelebrations";
import { useCrowdAudioSync } from "@/hooks/useCrowdAudioSync";
import { LiveScoreCard } from "@/components/LiveScoreCard";
import { BallByBall } from "@/components/BallByBall";
import { BatsmenCard } from "@/components/BatsmenCard";
import { BowlerCard } from "@/components/BowlerCard";
import { AIInsightsCard } from "@/components/AIInsightsCard";
import { MatchSummaryPanel } from "@/components/MatchSummaryPanel";
import { MatchChartsPanel } from "@/components/MatchChartsPanel";
import { CelebrationOverlay } from "@/components/CelebrationOverlay";
import { SummaryOverlay } from "@/components/SummaryOverlay";
import { BreakOverlay } from "@/components/BreakOverlay";
import { Loader2 } from "lucide-react";
import type { BatsmanStats } from "@/types/cricket";

interface TVDashboardProps {
  matchId: string;
}

export default function TVDashboard({ matchId }: TVDashboardProps) {
  const [currentTime, setCurrentTime] = useState(new Date());

  const {
    match,
    teamA,
    teamB,
    ballEvents,
    players,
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

  // Compute values needed for hooks BEFORE any early returns
  const currentInnings = match?.current_innings ?? 1;
  const batsmen = match ? getBatsmanStats(currentInnings) : [];

  // Celebrations hook - must be called before any early returns
  const { currentCelebration, dismissCelebration } = useCelebrations({
    ballEvents,
    batsmen,
    currentInnings,
    enabled: match?.status === "live",
  });

  // Sync crowd audio playback with all viewers
  useCrowdAudioSync({
    match,
    enabled: match?.status === "live",
  });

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
          <p className="text-muted-foreground text-2xl">
            {error || "Unable to load match data"}
          </p>
        </div>
      </div>
    );
  }

  const innings1Summary = getInningsSummary(1);
  const innings2Summary =
    currentInnings === 2 ? getInningsSummary(2) : undefined;
  const runRate = getRunRate(currentInnings);
  const bowlers = getBowlerStats(currentInnings);
  const recentBalls = getRecentBalls(currentInnings);
  const [striker, nonStriker] = getCurrentBatsmen(currentInnings);
  const currentBowler = getCurrentBowler(currentInnings);

  const batsmenAtCrease: BatsmanStats[] = [striker, nonStriker]
    .filter((id): id is string => Boolean(id))
    .map((id) => {
      const existing = batsmen.find((b) => b.player_id === id);
      if (existing) return existing;

      const playerName = players.find((p) => p.id === id)?.name || "Unknown";
      return {
        player_id: id,
        player_name: playerName,
        runs: 0,
        balls_faced: 0,
        fours: 0,
        sixes: 0,
        strike_rate: 0,
        is_out: false,
      };
    });

  return (
    <>
      {/* Break Overlay */}
      <BreakOverlay
        isActive={match.is_break_active || false}
        durationSeconds={match.break_duration_seconds || 300}
        startedAt={match.break_started_at}
        variant="tv"
        audioEnabled={(match as any).break_audio_enabled || false}
      />

      {/* Summary Overlay */}
      <SummaryOverlay
        isOpen={match.show_summary_on_live || false}
        match={match}
        teamA={teamA}
        teamB={teamB}
        batsmen={batsmen}
        bowlers={bowlers}
        ballEvents={ballEvents}
        currentInnings={currentInnings}
        variant="tv"
      />

      {/* Celebration Overlay */}
      {currentCelebration && (
        <CelebrationOverlay
          type={currentCelebration.type}
          playerName={currentCelebration.playerName}
          onDismiss={dismissCelebration}
        />
      )}

      <div className="min-h-screen bg-background p-4 lg:p-8 flex flex-col">
        {/* Top Bar - Branding & Time */}
        <div className="flex items-center justify-between mb-4 lg:mb-8">
          <div className="flex items-center gap-2 lg:gap-4">
            <h1 className="font-display text-xl lg:text-4xl font-bold gradient-text-primary">
              CricketScore
            </h1>
            {match.status === "live" && (
              <div className="live-indicator">
                <span className="font-display font-bold text-live text-sm lg:text-2xl">
                  LIVE
                </span>
              </div>
            )}
          </div>

          <div className="font-display text-lg lg:text-3xl text-muted-foreground">
            {currentTime.toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </div>
        </div>

        {/* Main Grid - Responsive */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 flex-1 overflow-auto pb-16">
          {/* Score Card - Full width on mobile, 8 cols on desktop */}
          <div className="lg:col-span-8">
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

          {/* Right Panel - Stack on mobile */}
          <div className="lg:col-span-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4 lg:gap-6">
            <BatsmenCard
              batsmen={batsmenAtCrease.length ? batsmenAtCrease : batsmen}
              currentStriker={striker}
              variant="tv"
            />
            <BowlerCard
              bowlers={bowlers}
              currentBowler={currentBowler}
              variant="tv"
            />
          </div>

          {/* Bottom Panel - Ball by Ball & Match Summary */}
          <div className="lg:col-span-6">
            <BallByBall balls={recentBalls} variant="tv" />
          </div>

          <div className="lg:col-span-6">
            <MatchSummaryPanel
              match={match}
              teamA={teamA}
              teamB={teamB}
              batsmen={batsmen}
              bowlers={bowlers}
              currentStriker={striker}
              currentNonStriker={nonStriker}
              variant="tv"
            />
          </div>

          {/* Charts Panel - Full Width */}
          <div className="lg:col-span-12">
            <MatchChartsPanel
              ballEvents={ballEvents}
              currentInnings={currentInnings}
              teamA={teamA}
              teamB={teamB}
              variant="tv"
            />
          </div>

          {/* AI Insights - Full Width */}
          <div className="lg:col-span-12">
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
        <div className="fixed bottom-0 left-0 right-0 bg-background/95 backdrop-blur border-t border-border px-4 lg:px-8 py-3 flex justify-between text-muted-foreground text-sm lg:text-lg">
          <span className="truncate">{match.venue}</span>
          <span className="font-display truncate ml-4">
            {teamA.name} vs {teamB.name} • {match.total_overs} Overs
          </span>
        </div>
      </div>
    </>
  );
}
