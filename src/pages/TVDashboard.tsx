import { AppearanceButton } from "@/components/AppearanceButton";
import { useEffect, useState } from "react";
import { useMatch } from "@/hooks/useMatch";
import { useCelebrations } from "@/hooks/useCelebrations";
import { useCrowdAudioSync } from "@/hooks/useCrowdAudioSync";
import { LiveScoreCard } from "@/components/LiveScoreCard";
import { BallChip } from "@/components/BallByBall";
import { BatsmenCard } from "@/components/BatsmenCard";
import { BowlerCard } from "@/components/BowlerCard";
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

  if (!match || !teamA || !teamB) {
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
        audioEnabled={match.break_audio_enabled || false}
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

      {/* One screen, no scrolling: a TV across the ground has no one to scroll it. */}
      <div className="app-surface flex h-[calc(100dvh-var(--safe-top)-var(--safe-bottom))] flex-col gap-4 overflow-hidden bg-background p-4 xl:p-6">
        <header className="flex items-center justify-between gap-4">
          <h1 className="truncate font-display text-3xl font-semibold leading-snug xl:text-5xl xl:leading-snug">
            {teamA.name} v {teamB.name}
          </h1>
          <span className="ml-auto">
            <AppearanceButton />
          </span>
          <span className="shrink-0 font-display text-3xl tabular-nums text-muted-foreground xl:text-4xl">
            {currentTime.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
          </span>
        </header>

        <main className="grid min-h-0 flex-1 grid-cols-12 gap-4">
          <div className="col-span-7 min-h-0">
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
          <div className="col-span-5 flex min-h-0 flex-col gap-4">
            <BatsmenCard
              batsmen={batsmenAtCrease.length ? batsmenAtCrease : batsmen}
              currentStriker={striker}
              variant="tv"
            />
            <BowlerCard bowlers={bowlers} currentBowler={currentBowler} variant="tv" />
            <div className="score-card-tv min-h-0 flex-1">
              <h3 className="mb-3 font-display text-2xl font-semibold">This over</h3>
              <div className="flex flex-wrap gap-3">
                {recentBalls
                  .filter((b) => b.over_number === recentBalls[recentBalls.length - 1].over_number)
                  .map((ball) => (
                    <BallChip key={ball.id} ball={ball} className="h-16 min-w-16 text-3xl" />
                  ))}
              </div>
            </div>
          </div>
        </main>
      </div>
    </>
  );
}
