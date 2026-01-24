import { useMatch } from "@/hooks/useMatch";
import { useCelebrations } from "@/hooks/useCelebrations";
import { useCrowdAudioSync } from "@/hooks/useCrowdAudioSync";
import { LiveScoreCard } from "@/components/LiveScoreCard";
import { BallByBall } from "@/components/BallByBall";
import { BatsmenCard } from "@/components/BatsmenCard";
import { BowlerCard } from "@/components/BowlerCard";
import { AIInsightsCard } from "@/components/AIInsightsCard";
import { SummaryOverlay } from "@/components/SummaryOverlay";
import { BreakOverlay } from "@/components/BreakOverlay";
import { CelebrationOverlay } from "@/components/CelebrationOverlay";
import { Loader2 } from "lucide-react";
import type { BatsmanStats } from "@/types/cricket";

interface LiveScorePageProps {
  matchId: string;
}

export default function LiveScorePage({ matchId }: LiveScorePageProps) {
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

  // All hooks MUST be called before any early returns
  const currentInnings = match?.current_innings || 1;
  const batsmen = match ? getBatsmanStats(currentInnings) : [];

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
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-12 h-12 animate-spin text-primary" />
      </div>
    );
  }

  if (error || !match || !teamA || !teamB) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="font-display text-2xl font-bold text-destructive mb-2">
            Match Not Found
          </h1>
          <p className="text-muted-foreground">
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
  const showSummary = match.show_summary_on_live;

  // Ensure BOTH batsmen at the crease render, even if one hasn't faced a ball yet
  // (so they may be missing from getBatsmanStats(), which is striker-based).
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
      {/* Celebration Overlay */}
      {currentCelebration && (
        <CelebrationOverlay
          type={currentCelebration.type}
          playerName={currentCelebration.playerName}
          onDismiss={dismissCelebration}
        />
      )}

      {/* Break Overlay */}
      <BreakOverlay
        isActive={match.is_break_active || false}
        durationSeconds={match.break_duration_seconds || 300}
        startedAt={match.break_started_at}
        audioEnabled={(match as any).break_audio_enabled || false}
      />

      {/* Summary Overlay - Shows previous innings data when in 2nd innings */}
      <SummaryOverlay
        isOpen={showSummary || false}
        match={match}
        teamA={teamA}
        teamB={teamB}
        batsmen={currentInnings === 2 ? getBatsmanStats(1) : batsmen}
        bowlers={currentInnings === 2 ? getBowlerStats(1) : bowlers}
        ballEvents={ballEvents}
        currentInnings={currentInnings === 2 ? 1 : currentInnings}
      />

      <div className="min-h-screen bg-background">
        {/* Header */}
        <header className="border-b border-border bg-card/50 backdrop-blur sticky top-0 z-10">
          <div className="container py-4">
            <div className="flex items-center justify-between">
              <h1 className="font-display text-xl font-bold">
                {teamA.short_name} vs {teamB.short_name}
              </h1>
              {match.status === "live" && (
                <div className="live-indicator">
                  <span className="font-display font-bold text-live text-sm">
                    LIVE
                  </span>
                </div>
              )}
              {match.status === "completed" && (
                <span className="font-display font-bold text-muted-foreground text-sm">
                  COMPLETED
                </span>
              )}
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="container py-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Column - Score & Ball by Ball */}
            <div className="lg:col-span-2 space-y-6">
              <LiveScoreCard
                match={match}
                teamA={teamA}
                teamB={teamB}
                innings1Summary={innings1Summary}
                innings2Summary={innings2Summary}
                runRate={runRate}
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <BatsmenCard
                  batsmen={batsmenAtCrease.length ? batsmenAtCrease : batsmen}
                  currentStriker={striker}
                />
                <BowlerCard bowlers={bowlers} currentBowler={currentBowler} />
              </div>

              <BallByBall balls={recentBalls} />
            </div>

            {/* Right Column - AI Insights */}
            <div className="space-y-6">
              <AIInsightsCard
                match={match}
                teamA={teamA}
                teamB={teamB}
                innings1Summary={innings1Summary}
                innings2Summary={innings2Summary}
              />
            </div>
          </div>
        </main>
      </div>
    </>
  );
}
