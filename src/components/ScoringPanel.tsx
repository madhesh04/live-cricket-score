import { useState, useCallback, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import type {
  Match,
  Player,
  ExtrasType,
  WicketType,
  BallEvent,
  InningsSummary,
} from "@/types/cricket";
import {
  Undo2,
  Check,
  Flag,
  RotateCcw,
  Circle,
  Zap,
  Trophy,
  Equal,
  Eye,
  EyeOff,
  Pause,
  Play,
  Timer,
  Volume2,
  VolumeX,
  Music,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";

interface ScoringPanelProps {
  match: Match;
  players: Player[];
  battingTeamId: string;
  bowlingTeamId: string;
  dismissedBatsmanIds?: string[];
  currentInnings: number;
  currentOver: number;
  ballsInOver: number;
  lastBallId?: string;
  lastBallEvent?: BallEvent;
  onBallRecorded: () => void;
  innings1Summary?: InningsSummary;
  innings2Summary?: InningsSummary;
  teamAName?: string;
  teamBName?: string;
}

const EXTRAS_OPTIONS: { value: ExtrasType; label: string }[] = [
  { value: "none", label: "None" },
  { value: "wide", label: "Wide" },
  { value: "no_ball", label: "No Ball" },
  { value: "bye", label: "Bye" },
  { value: "leg_bye", label: "Leg Bye" },
];

const WICKET_OPTIONS: { value: WicketType; label: string }[] = [
  { value: "none", label: "Not Out" },
  { value: "bowled", label: "Bowled" },
  { value: "caught", label: "Caught" },
  { value: "lbw", label: "LBW" },
  { value: "run_out", label: "Run Out" },
  { value: "stumped", label: "Stumped" },
  { value: "hit_wicket", label: "Hit Wicket" },
];

export function ScoringPanel({
  match,
  players,
  battingTeamId,
  bowlingTeamId,
  dismissedBatsmanIds = [],
  currentInnings,
  currentOver,
  ballsInOver,
  lastBallId,
  lastBallEvent,
  onBallRecorded,
  innings1Summary,
  innings2Summary,
  teamAName,
  teamBName,
}: ScoringPanelProps) {
  const [strikerId, setStrikerId] = useState<string>("");
  const [nonStrikerId, setNonStrikerId] = useState<string>("");
  const [bowlerId, setBowlerId] = useState<string>("");
  const [runs, setRuns] = useState(0);
  const [isBoundaryFour, setIsBoundaryFour] = useState(false);
  const [isBoundarySix, setIsBoundarySix] = useState(false);
  const [isDotBall, setIsDotBall] = useState(false);
  const [extrasType, setExtrasType] = useState<ExtrasType>("none");
  const [extrasRuns, setExtrasRuns] = useState(0);
  const [isWicket, setIsWicket] = useState(false);
  const [wicketType, setWicketType] = useState<WicketType>("none");
  const [wicketPlayerId, setWicketPlayerId] = useState<string>("");
  const [showTieDialog, setShowTieDialog] = useState(false);
  const [isCrowdPlaying, setIsCrowdPlaying] = useState(false);

  const battingPlayers = players.filter((p) => p.team_id === battingTeamId);
  // Only show bowlers and all-rounders in the bowler selection dropdown
  const bowlingPlayers = players.filter(
    (p) =>
      p.team_id === bowlingTeamId &&
      (p.role === "bowler" || p.role === "all_rounder"),
  );

  const dismissedSet = new Set(dismissedBatsmanIds);
  const availableBattingPlayers = battingPlayers.filter(
    (p) => !dismissedSet.has(p.id),
  );

  const isLegalDelivery = extrasType !== "wide" && extrasType !== "no_ball";

  const lastAppliedBallIdRef = useRef<string | null>(null);

  // Auto-populate striker/non-striker/bowler for the *next* ball whenever a new ball is recorded.
  // Key rule: don't make the scorer re-select every time.
  useEffect(() => {
    if (!lastBallEvent?.id) return;
    if (lastAppliedBallIdRef.current === lastBallEvent.id) return;

    const lastTotalRuns = lastBallEvent.runs + lastBallEvent.extras_runs;
    const wasLegalDelivery = lastBallEvent.is_legal_delivery;
    const wasWide = lastBallEvent.extras_type === "wide";

    const wasEndOfOver = wasLegalDelivery && lastBallEvent.ball_number === 6;

    // Start with the positions that were used *for* the last ball.
    let nextStriker = lastBallEvent.striker_id;
    let nextNonStriker = lastBallEvent.non_striker_id;

    // Rotate strike on odd totals for the delivery.
    // Requirement: wides must NOT trigger swapping.
    const swapForRuns = !wasWide && lastTotalRuns % 2 === 1;

    // Rotate at end of over (only if the last delivery was legal).
    // We use ball_number===6 because it's the 6th legal delivery of that over.
    const swapForEndOfOver = wasEndOfOver;

    // XOR swap (swap if exactly one condition true)
    if (swapForRuns !== swapForEndOfOver) {
      [nextStriker, nextNonStriker] = [nextNonStriker, nextStriker];
    }

    // If wicket fell, clear only the dismissed player's slot.
    const dismissedId = lastBallEvent.is_wicket
      ? lastBallEvent.wicket_player_id
      : null;
    if (dismissedId && dismissedId === nextStriker) nextStriker = "";
    if (dismissedId && dismissedId === nextNonStriker) nextNonStriker = "";

    setStrikerId(nextStriker || "");
    setNonStrikerId(nextNonStriker || "");
    // Force bowler re-selection at the start of a new over.
    setBowlerId(wasEndOfOver ? "" : lastBallEvent.bowler_id || "");

    lastAppliedBallIdRef.current = lastBallEvent.id;
  }, [lastBallEvent?.id]);

  // When innings changes (or a new match is loaded), allow auto-population to run again.
  useEffect(() => {
    lastAppliedBallIdRef.current = null;
    // keep existing selections until we have a lastBallEvent for the new innings
    // (or scorer chooses for the first ball)
  }, [match.id, currentInnings]);

  // Auto-set runs based on quick buttons
  useEffect(() => {
    if (isBoundaryFour) {
      setRuns(4);
      setIsBoundarySix(false);
      setIsDotBall(false);
    }
  }, [isBoundaryFour]);

  useEffect(() => {
    if (isBoundarySix) {
      setRuns(6);
      setIsBoundaryFour(false);
      setIsDotBall(false);
    }
  }, [isBoundarySix]);

  useEffect(() => {
    if (isDotBall) {
      setRuns(0);
      setIsBoundaryFour(false);
      setIsBoundarySix(false);
    }
  }, [isDotBall]);

  // Reset boundary flags when runs change manually
  useEffect(() => {
    if (runs !== 4) setIsBoundaryFour(false);
    if (runs !== 6) setIsBoundarySix(false);
    if (runs !== 0) setIsDotBall(false);
  }, [runs]);

  const resetBallState = useCallback(() => {
    setRuns(0);
    setIsBoundaryFour(false);
    setIsBoundarySix(false);
    setIsDotBall(false);
    setExtrasType("none");
    setExtrasRuns(0);
    setIsWicket(false);
    setWicketType("none");
    setWicketPlayerId("");
  }, []);

  const swapBatsmen = useCallback(() => {
    const temp = strikerId;
    setStrikerId(nonStrikerId);
    setNonStrikerId(temp);
  }, [strikerId, nonStrikerId]);

  const handleSubmitBall = async () => {
    if (!strikerId || !nonStrikerId || !bowlerId) {
      toast.error("Please select striker, non-striker, and bowler");
      return;
    }

    if (strikerId === nonStrikerId) {
      toast.error("Striker and non-striker must be different");
      return;
    }

    if (isWicket && !wicketPlayerId) {
      toast.error("Please select the dismissed batsman");
      return;
    }

    // Calculate these BEFORE any state changes for optimistic update
    const totalRuns = runs + (extrasType !== "none" ? extrasRuns || 1 : 0);
    const isEndOfOver = isLegalDelivery && (ballsInOver % 6) + 1 === 6;
    const shouldSwapForRuns = extrasType !== "wide" && totalRuns % 2 === 1;
    const currentWicketPlayerId = isWicket ? wicketPlayerId : null;

    // Show appropriate toast immediately (optimistic)
    let message = "";
    if (isDotBall) message = "DOT BALL! 🔴";
    else if (isBoundaryFour) message = "FOUR! 🟢";
    else if (isBoundarySix) message = "SIX! 🟣";
    else if (isWicket) message = "WICKET! 🏏";
    else message = `${runs} run(s) recorded`;
    toast.success(message);

    // Optimistically update UI state immediately
    let nextStriker = strikerId;
    let nextNonStriker = nonStrikerId;

    // Rotate strike on odd runs (XOR with end of over)
    if (shouldSwapForRuns !== isEndOfOver) {
      [nextStriker, nextNonStriker] = [nextNonStriker, nextStriker];
    }

    // If wicket, clear the dismissed batsman
    if (currentWicketPlayerId) {
      if (currentWicketPlayerId === nextStriker) nextStriker = "";
      if (currentWicketPlayerId === nextNonStriker) nextNonStriker = "";
    }

    setStrikerId(nextStriker);
    setNonStrikerId(nextNonStriker);

    // If over completed, force selection of a new bowler
    if (isEndOfOver) {
      setBowlerId("");
    }

    resetBallState();

    // Fire-and-forget database insert (no await blocking UI)
    const ballEvent = {
      match_id: match.id,
      innings: currentInnings,
      over_number: currentOver,
      ball_number: (ballsInOver % 6) + 1,
      striker_id: strikerId,
      non_striker_id: nonStrikerId,
      bowler_id: bowlerId,
      runs,
      extras_type: extrasType,
      extras_runs: extrasType !== "none" ? extrasRuns || 1 : 0,
      is_wicket: isWicket,
      wicket_type: isWicket ? wicketType : "none",
      wicket_player_id: currentWicketPlayerId,
      is_legal_delivery: isLegalDelivery,
      is_boundary_four: isBoundaryFour || (runs === 4 && extrasType === "none"),
      is_boundary_six: isBoundarySix || (runs === 6 && extrasType === "none"),
    };

    supabase
      .from("ball_events")
      .insert(ballEvent)
      .then(({ error }) => {
        if (error) {
          toast.error("Failed to save ball - please check connection");
          console.error("Ball insert error:", error);
        }
        onBallRecorded();
      });
  };

  const handleUndoLastBall = async () => {
    if (!lastBallId) {
      toast.error("No ball to undo");
      return;
    }

    try {
      const { error } = await supabase
        .from("ball_events")
        .update({ is_deleted: true })
        .eq("id", lastBallId);

      if (error) throw error;

      toast.success("Last ball undone");
      onBallRecorded();
    } catch (err) {
      toast.error("Failed to undo ball");
    }
  };

  const handleEndInnings = async () => {
    if (currentInnings >= 2) {
      // Check if it's a tie
      const team1Score = innings1Summary?.total_runs ?? 0;
      const team2Score = innings2Summary?.total_runs ?? 0;

      if (team1Score === team2Score) {
        // Show tie dialog for super over option
        setShowTieDialog(true);
        return;
      }

      // Determine winner
      const winnerId =
        team2Score > team1Score
          ? match.toss_decision === "bat"
            ? match.toss_winner_id === match.team_a_id
              ? match.team_b_id
              : match.team_a_id
            : match.toss_winner_id
          : match.toss_decision === "bat"
            ? match.toss_winner_id
            : match.toss_winner_id === match.team_a_id
              ? match.team_b_id
              : match.team_a_id;

      await supabase
        .from("matches")
        .update({
          status: "completed",
          result: "won",
          winner_team_id: winnerId,
        })
        .eq("id", match.id);
      toast.success("Match completed!");
    } else {
      await supabase
        .from("matches")
        .update({ current_innings: 2 })
        .eq("id", match.id);
      setStrikerId("");
      setNonStrikerId("");
      setBowlerId("");
      toast.success("Second innings started");
    }
    onBallRecorded();
  };

  const handleEndMatchAsTied = async () => {
    await supabase
      .from("matches")
      .update({
        status: "completed",
        result: "tied",
      })
      .eq("id", match.id);
    setShowTieDialog(false);
    toast.success("Match ended as TIED!");
    onBallRecorded();
  };

  const handleStartSuperOver = async () => {
    // Create a new super over match linked to this match
    const { data: superOverMatch, error } = await supabase
      .from("matches")
      .insert({
        team_a_id: match.team_a_id,
        team_b_id: match.team_b_id,
        total_overs: 1,
        status: "live",
        toss_winner_id: match.toss_winner_id,
        toss_decision: match.toss_decision,
        current_innings: 1,
        venue: match.venue,
        is_super_over: true,
        parent_match_id: match.id,
      })
      .select()
      .single();

    if (error) {
      toast.error("Failed to start super over");
      return;
    }

    // Mark original match as super_over result
    await supabase
      .from("matches")
      .update({
        status: "completed",
        result: "super_over",
      })
      .eq("id", match.id);

    setShowTieDialog(false);
    toast.success("Super Over started! Switch to the new match.");
    onBallRecorded();
  };

  // Auto-end innings when overs are completed
  useEffect(() => {
    if (!match || !innings1Summary) return;

    const currentSummary =
      currentInnings === 1 ? innings1Summary : innings2Summary;
    if (!currentSummary) return;

    const totalLegalBalls = match.total_overs * 6;
    const isAllOut = currentSummary.wickets >= 10;
    const isOversComplete = currentSummary.legal_balls >= totalLegalBalls;

    if ((isAllOut || isOversComplete) && match.status === "live") {
      // Auto-trigger end of innings
      handleEndInnings();
    }
  }, [
    innings1Summary?.legal_balls,
    innings1Summary?.wickets,
    innings2Summary?.legal_balls,
    innings2Summary?.wickets,
    match?.total_overs,
    currentInnings,
  ]);

  // Toggle summary visibility on live view
  const handleToggleSummary = async () => {
    const newValue = !match.show_summary_on_live;
    await supabase
      .from("matches")
      .update({ show_summary_on_live: newValue })
      .eq("id", match.id);
    toast.success(
      newValue ? "Summary visible on live view" : "Summary hidden on live view",
    );
    onBallRecorded();
  };

  // Break duration state (in minutes for UI)
  const [breakDurationMinutes, setBreakDurationMinutes] = useState(
    Math.floor((match.break_duration_seconds || 300) / 60),
  );

  // Toggle break mode
  const handleToggleBreak = async () => {
    const newValue = !match.is_break_active;
    const durationSeconds = breakDurationMinutes * 60;

    await supabase
      .from("matches")
      .update({
        is_break_active: newValue,
        break_duration_seconds: durationSeconds,
        break_started_at: newValue ? new Date().toISOString() : null,
      })
      .eq("id", match.id);
    toast.success(
      newValue ? `Break started (${breakDurationMinutes} min)` : "Break ended",
    );
    onBallRecorded();
  };

  // Toggle break audio
  const handleToggleBreakAudio = async () => {
    const newValue = !(match as any).break_audio_enabled;

    await supabase
      .from("matches")
      .update({ break_audio_enabled: newValue })
      .eq("id", match.id);
    toast.success(newValue ? "Break audio enabled" : "Break audio disabled");
    onBallRecorded();
  };

  // Manual crowd audio controls - synced across all devices
  const handleToggleCrowdAudio = async () => {
    const newValue = !(match.crowd_audio_enabled || false);

    try {
      const { error } = await supabase
        .from("matches")
        .update({
          crowd_audio_enabled: newValue,
          crowd_audio_started_at: newValue ? new Date().toISOString() : null,
        })
        .eq("id", match.id);

      if (error) {
        toast.error("Failed to toggle crowd audio");
        return;
      }

      // Optimistically update local state
      setIsCrowdPlaying(newValue);
      toast.success(
        newValue ? "Crowd audio playing on all devices" : "Crowd audio stopped",
      );
      onBallRecorded();
    } catch (err) {
      toast.error("Failed to toggle crowd audio");
      console.error("Crowd audio toggle error:", err);
    }
  };

  return (
    <div className="admin-panel p-3 sm:p-4 md:p-6 space-y-4 sm:space-y-5 md:space-y-6">
      {/* Header with Over Info */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4">
        <h2 className="font-display text-xl sm:text-2xl font-bold">
          Scoring Panel
        </h2>
        <div className="flex items-center gap-2 sm:gap-3">
          <Badge
            variant="outline"
            className="font-display text-sm sm:text-base px-2 sm:px-4 py-1 sm:py-2"
          >
            Over {currentOver + 1}.{ballsInOver % 6} / {match.total_overs}
          </Badge>
        </div>
      </div>

      {/* Admin Controls for Live View */}
      <Card className="bg-muted/30 border-border">
        <CardContent className="p-3 sm:p-4 md:py-4 space-y-3 sm:space-y-4">
          <h3 className="font-medium text-xs sm:text-sm text-muted-foreground uppercase tracking-wide">
            Live View Controls
          </h3>
          <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3 sm:gap-4">
            {/* Summary Toggle */}
            <div className="flex items-center gap-2 sm:gap-3">
              <Switch
                checked={match.show_summary_on_live || false}
                onCheckedChange={handleToggleSummary}
              />
              <label className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm whitespace-nowrap">
                {match.show_summary_on_live ? (
                  <Eye className="w-3 h-3 sm:w-4 sm:h-4" />
                ) : (
                  <EyeOff className="w-3 h-3 sm:w-4 sm:h-4" />
                )}
                Show Summary
              </label>
            </div>

            {/* Break Toggle with Duration */}
            <div className="flex items-center gap-2 sm:gap-3">
              <Switch
                checked={match.is_break_active || false}
                onCheckedChange={handleToggleBreak}
              />
              <label className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm whitespace-nowrap">
                {match.is_break_active ? (
                  <Pause className="w-3 h-3 sm:w-4 sm:h-4 text-amber-500" />
                ) : (
                  <Play className="w-3 h-3 sm:w-4 sm:h-4" />
                )}
                Break Mode
              </label>
            </div>

            {/* Break Audio Toggle */}
            <div className="flex items-center gap-2 sm:gap-3">
              <Switch
                checked={(match as any).break_audio_enabled || false}
                onCheckedChange={handleToggleBreakAudio}
              />
              <label className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm whitespace-nowrap">
                {(match as any).break_audio_enabled ? (
                  <Volume2 className="w-3 h-3 sm:w-4 sm:h-4 text-primary" />
                ) : (
                  <VolumeX className="w-3 h-3 sm:w-4 sm:h-4" />
                )}
                Break Audio
              </label>
            </div>

            {/* Break Duration Input */}
            {!match.is_break_active && (
              <div className="flex items-center gap-1 sm:gap-2">
                <Timer className="w-3 h-3 sm:w-4 sm:h-4 text-muted-foreground flex-shrink-0" />
                <Input
                  type="number"
                  min={1}
                  max={60}
                  value={breakDurationMinutes}
                  onChange={(e) =>
                    setBreakDurationMinutes(
                      Math.max(1, Math.min(60, parseInt(e.target.value) || 5)),
                    )
                  }
                  className="w-12 sm:w-16 h-7 sm:h-8 text-center text-xs sm:text-sm"
                />
                <span className="text-xs sm:text-sm text-muted-foreground whitespace-nowrap">
                  min
                </span>
              </div>
            )}

            {/* Manual Crowd Audio Control */}
            <Button
              variant={isCrowdPlaying ? "default" : "outline"}
              size="sm"
              onClick={handleToggleCrowdAudio}
              className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm"
            >
              <Music className="w-3 h-3 sm:w-4 sm:h-4" />
              <span className="hidden sm:inline">
                {isCrowdPlaying ? "Stop Crowd" : "Play Crowd"}
              </span>
              <span className="sm:hidden">
                {isCrowdPlaying ? "Stop" : "Play"}
              </span>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Current Ball Info Card */}
      <Card className="bg-primary/5 border-primary/20">
        <CardContent className="p-3 sm:p-4">
          <div className="flex items-center justify-between text-xs sm:text-sm">
            <span className="text-muted-foreground">Next Ball:</span>
            <span className="font-display font-bold text-base sm:text-lg">
              {currentOver}.{(ballsInOver % 6) + 1}
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Player Selection - Required for EVERY ball */}
      <div className="space-y-3 sm:space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-3">
          <h3 className="font-medium text-xs sm:text-sm text-muted-foreground uppercase tracking-wide">
            Select Players for This Ball
          </h3>
          <Button
            variant="ghost"
            size="sm"
            onClick={swapBatsmen}
            disabled={!strikerId || !nonStrikerId}
            className="text-primary text-xs sm:text-sm"
          >
            <RotateCcw className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
            Swap Batsmen
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:gap-4">
          {/* Striker */}
          <div className="space-y-2">
            <label className="text-xs sm:text-sm font-medium flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-primary flex-shrink-0" />
              Striker (On Strike) *
            </label>
            <Select value={strikerId} onValueChange={setStrikerId}>
              <SelectTrigger
                className={cn(
                  "text-xs sm:text-sm",
                  !strikerId && "border-destructive",
                )}
              >
                <SelectValue placeholder="Select striker" />
              </SelectTrigger>
              <SelectContent className="bg-popover">
                {availableBattingPlayers
                  .filter((p) => p.id !== nonStrikerId)
                  .map((p) => (
                    <SelectItem
                      key={p.id}
                      value={p.id}
                      className="text-xs sm:text-sm"
                    >
                      {p.name} {p.jersey_number ? `#${p.jersey_number}` : ""}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>

          {/* Non-Striker */}
          <div className="space-y-2">
            <label className="text-xs sm:text-sm font-medium flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-muted-foreground flex-shrink-0" />
              Non-Striker *
            </label>
            <Select value={nonStrikerId} onValueChange={setNonStrikerId}>
              <SelectTrigger
                className={cn(
                  "text-xs sm:text-sm",
                  !nonStrikerId && "border-destructive",
                )}
              >
                <SelectValue placeholder="Select non-striker" />
              </SelectTrigger>
              <SelectContent className="bg-popover">
                {availableBattingPlayers
                  .filter((p) => p.id !== strikerId)
                  .map((p) => (
                    <SelectItem
                      key={p.id}
                      value={p.id}
                      className="text-xs sm:text-sm"
                    >
                      {p.name} {p.jersey_number ? `#${p.jersey_number}` : ""}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>

          {/* Bowler */}
          <div className="space-y-2">
            <label className="text-xs sm:text-sm font-medium flex items-center gap-2">
              <Zap className="w-3 h-3 text-amber-500 flex-shrink-0" />
              Bowler *
            </label>
            <Select value={bowlerId} onValueChange={setBowlerId}>
              <SelectTrigger
                className={cn(
                  "text-xs sm:text-sm",
                  !bowlerId && "border-destructive",
                )}
              >
                <SelectValue placeholder="Select bowler" />
              </SelectTrigger>
              <SelectContent className="bg-popover">
                {bowlingPlayers.map((p) => (
                  <SelectItem
                    key={p.id}
                    value={p.id}
                    className="text-xs sm:text-sm"
                  >
                    {p.name} {p.jersey_number ? `#${p.jersey_number}` : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Quick Actions - Boundary, Six, Dot Ball */}
      <div className="space-y-2 sm:space-y-3">
        <h3 className="font-medium text-xs sm:text-sm text-muted-foreground uppercase tracking-wide">
          Quick Actions
        </h3>
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          <Button
            variant={isDotBall ? "default" : "outline"}
            size="lg"
            className={cn(
              "h-14 sm:h-16 flex flex-col gap-0.5 sm:gap-1",
              isDotBall && "bg-slate-600 hover:bg-slate-700 border-slate-500",
            )}
            onClick={() => setIsDotBall(!isDotBall)}
          >
            <Circle className="w-4 sm:w-5 h-4 sm:h-5" />
            <span className="text-xs">Dot Ball</span>
          </Button>

          <Button
            variant={isBoundaryFour ? "default" : "outline"}
            size="lg"
            className={cn(
              "h-14 sm:h-16 flex flex-col gap-0.5 sm:gap-1",
              isBoundaryFour &&
                "bg-boundary-four hover:bg-boundary-four/90 border-boundary-four",
            )}
            onClick={() => setIsBoundaryFour(!isBoundaryFour)}
          >
            <span className="font-display text-lg sm:text-xl font-bold">4</span>
            <span className="text-xs">Boundary</span>
          </Button>

          <Button
            variant={isBoundarySix ? "default" : "outline"}
            size="lg"
            className={cn(
              "h-14 sm:h-16 flex flex-col gap-0.5 sm:gap-1",
              isBoundarySix &&
                "bg-boundary-six hover:bg-boundary-six/90 border-boundary-six",
            )}
            onClick={() => setIsBoundarySix(!isBoundarySix)}
          >
            <span className="font-display text-lg sm:text-xl font-bold">6</span>
            <span className="text-xs">Sixer</span>
          </Button>
        </div>
      </div>

      {/* Runs Selection */}
      <div className="space-y-2 sm:space-y-3">
        <h3 className="font-medium text-xs sm:text-sm text-muted-foreground uppercase tracking-wide">
          Runs Scored
        </h3>
        <div className="flex gap-1.5 sm:gap-2 flex-wrap">
          {[0, 1, 2, 3, 4, 5, 6].map((r) => (
            <Button
              key={r}
              variant={runs === r ? "default" : "secondary"}
              size="lg"
              className={cn(
                "w-10 sm:w-12 h-10 sm:h-12 text-base sm:text-lg font-display",
                runs === r &&
                  r === 4 &&
                  "bg-boundary-four hover:bg-boundary-four/90",
                runs === r &&
                  r === 6 &&
                  "bg-boundary-six hover:bg-boundary-six/90",
                runs === r && r === 0 && "bg-slate-600 hover:bg-slate-700",
              )}
              onClick={() => setRuns(r)}
            >
              {r}
            </Button>
          ))}
        </div>
      </div>

      {/* Extras */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
        <div className="space-y-2">
          <h3 className="font-medium text-xs sm:text-sm text-muted-foreground uppercase tracking-wide">
            Extras
          </h3>
          <Select
            value={extrasType}
            onValueChange={(v) => setExtrasType(v as ExtrasType)}
          >
            <SelectTrigger className="text-xs sm:text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-popover">
              {EXTRAS_OPTIONS.map((e) => (
                <SelectItem
                  key={e.value}
                  value={e.value}
                  className="text-xs sm:text-sm"
                >
                  {e.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {extrasType !== "none" && (
          <div className="space-y-2">
            <h3 className="font-medium text-xs sm:text-sm text-muted-foreground uppercase tracking-wide">
              Extra Runs
            </h3>
            <div className="flex gap-1.5 sm:gap-2">
              {[1, 2, 3, 4, 5].map((r) => (
                <Button
                  key={r}
                  variant={extrasRuns === r ? "default" : "secondary"}
                  size="sm"
                  className="w-8 sm:w-10 h-8 sm:h-10 text-xs sm:text-sm"
                  onClick={() => setExtrasRuns(r)}
                >
                  {r}
                </Button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Wicket */}
      <div className="space-y-3 sm:space-y-4">
        <Button
          variant={isWicket ? "destructive" : "outline"}
          size="lg"
          className="w-full h-12 sm:h-14 text-base sm:text-lg"
          onClick={() => setIsWicket(!isWicket)}
        >
          {isWicket ? "🏏 WICKET!" : "Wicket?"}
        </Button>

        {isWicket && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4 p-3 sm:p-4 bg-destructive/10 rounded-lg border border-destructive/30">
            <div className="space-y-2">
              <label className="text-xs sm:text-sm font-medium">
                Wicket Type
              </label>
              <Select
                value={wicketType}
                onValueChange={(v) => setWicketType(v as WicketType)}
              >
                <SelectTrigger className="text-xs sm:text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-popover">
                  {WICKET_OPTIONS.filter((w) => w.value !== "none").map((w) => (
                    <SelectItem
                      key={w.value}
                      value={w.value}
                      className="text-xs sm:text-sm"
                    >
                      {w.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-xs sm:text-sm font-medium">
                Dismissed Batsman
              </label>
              <Select value={wicketPlayerId} onValueChange={setWicketPlayerId}>
                <SelectTrigger className="text-xs sm:text-sm">
                  <SelectValue placeholder="Who is out?" />
                </SelectTrigger>
                <SelectContent className="bg-popover">
                  {strikerId && (
                    <SelectItem
                      value={strikerId}
                      className="text-xs sm:text-sm"
                    >
                      {battingPlayers.find((p) => p.id === strikerId)?.name ||
                        "Striker"}
                    </SelectItem>
                  )}
                  {nonStrikerId && (
                    <SelectItem
                      value={nonStrikerId}
                      className="text-xs sm:text-sm"
                    >
                      {battingPlayers.find((p) => p.id === nonStrikerId)
                        ?.name || "Non-Striker"}
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>
          </div>
        )}
      </div>

      {/* Submit Actions */}
      <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 pt-3 sm:pt-4 border-t border-border">
        <Button
          size="lg"
          className="flex-1 h-11 sm:h-14 text-sm sm:text-lg"
          onClick={handleSubmitBall}
          disabled={!strikerId || !nonStrikerId || !bowlerId}
        >
          <Check className="w-4 sm:w-5 h-4 sm:h-5 mr-1 sm:mr-2" />
          Submit Ball
        </Button>

        <Button
          variant="secondary"
          size="lg"
          className="h-11 sm:h-14 text-sm sm:text-base"
          onClick={handleUndoLastBall}
          disabled={!lastBallId}
        >
          <Undo2 className="w-4 sm:w-5 h-4 sm:h-5 mr-1 sm:mr-2" />
          Undo
        </Button>

        <Button
          variant="secondary"
          size="lg"
          className="h-11 sm:h-14 text-sm sm:text-base"
          onClick={handleEndInnings}
        >
          <Flag className="w-4 sm:w-5 h-4 sm:h-5 mr-1 sm:mr-2" />
          {currentInnings === 1 ? "End Innings" : "End Match"}
        </Button>
      </div>

      {/* Status Info */}
      {!isLegalDelivery && (
        <div className="text-xs sm:text-sm text-amber-500 bg-amber-500/10 p-2 sm:p-3 rounded-lg">
          ⚠️ {extrasType === "wide" ? "Wide" : "No Ball"} - This delivery won't
          count towards the over
        </div>
      )}

      {/* Auto-rotation info */}
      <div className="text-xs text-muted-foreground space-y-0.5">
        <p>✓ Strike rotates automatically on odd runs</p>
        <p>✓ Strike rotates automatically at end of over</p>
        <p>✓ Dismissed batsman is cleared for new selection</p>
      </div>

      {/* Tie Dialog */}
      <AlertDialog open={showTieDialog} onOpenChange={setShowTieDialog}>
        <AlertDialogContent className="mx-2">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-base sm:text-lg">
              <Equal className="w-4 sm:w-5 h-4 sm:h-5 text-amber-500" />
              Match Tied!
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-2 text-xs sm:text-sm">
              <p>
                Both teams scored{" "}
                <strong>{innings1Summary?.total_runs ?? 0} runs</strong>.
              </p>
              <p>How would you like to proceed?</p>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col sm:flex-row gap-2">
            <AlertDialogCancel className="text-xs sm:text-sm">
              Cancel
            </AlertDialogCancel>
            <Button
              variant="outline"
              onClick={handleEndMatchAsTied}
              className="border-amber-500 text-amber-600 hover:bg-amber-50 text-xs sm:text-sm"
            >
              <Equal className="w-3 sm:w-4 h-3 sm:h-4 mr-1 sm:mr-2" />
              End as Tied
            </Button>
            <Button
              onClick={handleStartSuperOver}
              className="bg-primary text-xs sm:text-sm"
            >
              <Trophy className="w-3 sm:w-4 h-3 sm:h-4 mr-1 sm:mr-2" />
              Start Super Over
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
