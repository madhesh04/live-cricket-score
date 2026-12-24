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
  BatsmanStats,
  BowlerStats,
} from "@/types/cricket";
import {
  Undo2,
  Check,
  Flag,
  RotateCcw,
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
import {
  battingFirstTeamId,
  inningsOutcome,
  maxWickets,
  nextBatsmen,
} from "@/lib/scoring";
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
  lastBallEvent?: BallEvent;
  /** What Undo removes. In an empty second innings this is the last ball of the first. */
  undoBall?: BallEvent;
  /** Resolves to false if the match could not be reloaded. */
  onBallRecorded: () => void | Promise<boolean | void>;
  innings1Summary?: InningsSummary;
  innings2Summary?: InningsSummary;
  batsmanStats: BatsmanStats[];
  bowlerStats: BowlerStats[];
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
  lastBallEvent,
  undoBall,
  onBallRecorded,
  innings1Summary,
  innings2Summary,
  batsmanStats,
  bowlerStats,
}: ScoringPanelProps) {
  const [strikerId, setStrikerId] = useState<string>("");
  const [nonStrikerId, setNonStrikerId] = useState<string>("");
  const [bowlerId, setBowlerId] = useState<string>("");
  const [runs, setRuns] = useState(0);
  const [extrasType, setExtrasType] = useState<ExtrasType>("none");
  const [extrasRuns, setExtrasRuns] = useState(0);
  const [isWicket, setIsWicket] = useState(false);
  const [wicketType, setWicketType] = useState<WicketType>("none");
  const [wicketPlayerId, setWicketPlayerId] = useState<string>("");
  const [showTieDialog, setShowTieDialog] = useState(false);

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

  const isCrowdPlaying = !!match.crowd_audio_enabled;
  const isLegalDelivery = extrasType !== "wide" && extrasType !== "no_ball";
  const offTheBat = extrasType === "none" || extrasType === "no_ball";
  // Wides, byes and leg byes never carry runs off the bat.
  const chooseExtras = (type: ExtrasType) => {
    setExtrasType(type);
    setExtrasRuns(type === "none" ? 0 : 1);
    if (type !== "none" && type !== "no_ball") setRuns(0);
  };

  const [editingPlayers, setEditingPlayers] = useState(false);
  const [showControls, setShowControls] = useState(false);
  const nameOf = (id: string) => players.find((p) => p.id === id)?.name;
  const figures = (id: string) => batsmanStats.find((b) => b.player_id === id);
  const bowling = bowlerStats.find((b) => b.player_id === bowlerId);

  const lastAppliedBallIdRef = useRef<string | null>(null);
  // Set by Undo, so the refresh that follows keeps the restored players.
  const undoneBallIdRef = useRef<string | null>(null);

  // Auto-populate striker/non-striker/bowler for the *next* ball whenever a new ball is recorded.
  // Key rule: don't make the scorer re-select every time.
  useEffect(() => {
    if (!lastBallEvent?.id) return;
    if (lastAppliedBallIdRef.current === lastBallEvent.id) return;
    if (undoneBallIdRef.current && undoneBallIdRef.current !== lastBallEvent.id) {
      undoneBallIdRef.current = null;
      lastAppliedBallIdRef.current = lastBallEvent.id;
      return;
    }

    const wasEndOfOver =
      lastBallEvent.is_legal_delivery && lastBallEvent.ball_number === 6;
    let [nextStriker, nextNonStriker] = nextBatsmen(lastBallEvent);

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
    // Runs once per new ball; other changes to the same ball must not reset selections.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastBallEvent?.id]);

  // When innings changes (or a new match is loaded), allow auto-population to run again.
  useEffect(() => {
    lastAppliedBallIdRef.current = null;
    // keep existing selections until we have a lastBallEvent for the new innings
    // (or scorer chooses for the first ball)
  }, [match.id, currentInnings]);

  const resetBallState = useCallback(() => {
    setRuns(0);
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

  // The ref blocks a second tap before React has re-rendered the disabled button.
  const savingRef = useRef(false);
  const [saving, setSaving] = useState(false);
  const withSaveLock = async (action: () => Promise<void>) => {
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    try {
      await action();
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  // After a write, scoring stays blocked until the match has been reloaded,
  // otherwise the next ball would be numbered from stale data.
  const [needsReload, setNeedsReload] = useState(false);
  const reload = async () => {
    setNeedsReload((await onBallRecorded()) === false);
  };
  const busy = saving || needsReload;

  const handleSubmitBall = async () => {
    if (!strikerId || !nonStrikerId || !bowlerId) {
      toast.error("Please select striker, non-striker, and bowler");
      return;
    }

    if (strikerId === nonStrikerId) {
      toast.error("Striker and non-striker must be different");
      return;
    }

    // Without a type the wicket would not be credited to anyone.
    if (isWicket && wicketType === "none") {
      toast.error("Please select how the batsman got out");
      return;
    }

    if (isWicket && !wicketPlayerId) {
      toast.error("Please select the dismissed batsman");
      return;
    }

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
      wicket_player_id: isWicket ? wicketPlayerId : null,
      is_legal_delivery: isLegalDelivery,
      is_boundary_four: runs === 4 && offTheBat,
      is_boundary_six: runs === 6 && offTheBat,
    };

    let message = "Ball saved";
    if (isWicket) message = "Wicket saved";
    else if (runs === 4 && offTheBat) message = "Four saved";
    else if (runs === 6 && offTheBat) message = "Six saved";

    await withSaveLock(async () => {
      const { error } = await supabase.from("ball_events").insert(ballEvent);
      if (error) {
        // Keep the scorer's selections so the ball can be submitted again.
        toast.error("Failed to save ball - please check connection");
        console.error("Ball insert error:", error);
        return;
      }
      toast.success(message);
      undoneBallIdRef.current = null;
      resetBallState();
      await reload();
    });
  };

  const handleUndoLastBall = async () => {
    if (!undoBall) {
      toast.error("No ball to undo");
      return;
    }

    await withSaveLock(async () => {
      undoneBallIdRef.current = undoBall.id;
      // One database call: the delete and any reopening happen together or not at all.
      const { error } = await supabase.rpc("undo_delivery", {
        _ball_id: undoBall.id,
      });
      if (error) {
        undoneBallIdRef.current = null;
        toast.error(
          error.code === "PGRST202"
            ? "Undo needs the latest database migration"
            : "Failed to undo ball",
        );
        return;
      }

      setStrikerId(undoBall.striker_id);
      setNonStrikerId(undoBall.non_striker_id);
      setBowlerId(undoBall.bowler_id);
      toast.success("Last ball undone");
      await reload();
    });
  };

  const endInnings = async () => {
    if (currentInnings >= 2) {
      // Check if it's a tie
      const team1Score = innings1Summary?.total_runs ?? 0;
      const team2Score = innings2Summary?.total_runs ?? 0;

      if (team1Score === team2Score) {
        // Show tie dialog for super over option
        setShowTieDialog(true);
        return;
      }

      const firstId = battingFirstTeamId(match);
      const secondId =
        firstId === match.team_a_id ? match.team_b_id : match.team_a_id;

      const { error } = await supabase
        .from("matches")
        .update({
          status: "completed",
          result: "won",
          winner_team_id: team2Score > team1Score ? secondId : firstId,
        })
        .eq("id", match.id);
      if (error) {
        toast.error("Failed to complete match");
        return;
      }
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
    await reload();
  };

  // Shares the save lock, so Undo cannot run while a result is still being written.
  const handleEndInnings = () => withSaveLock(endInnings);

  const handleEndMatchAsTied = () =>
    withSaveLock(async () => {
      const { error } = await supabase
        .from("matches")
        .update({
          status: "completed",
          result: "tied",
        })
        .eq("id", match.id);
      if (error) {
        toast.error("Failed to end the match");
        return;
      }
      setShowTieDialog(false);
      toast.success("Match ended as TIED!");
      await reload();
    });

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

  // End the innings or match as soon as the rules say it is over
  const autoEndedRef = useRef<string | null>(null);
  useEffect(() => {
    if (busy) return;
    const summary = currentInnings === 1 ? innings1Summary : innings2Summary;
    if (!summary || match.status !== "live") return;

    const outcome = inningsOutcome({
      innings: currentInnings,
      runs: summary.total_runs,
      wickets: summary.wickets,
      legalBalls: summary.legal_balls,
      firstInningsRuns: innings1Summary?.total_runs ?? 0,
      totalOvers: match.total_overs,
      maxWickets: maxWickets(battingPlayers.length, !!match.is_super_over),
    });
    if (outcome === "continue") {
      autoEndedRef.current = null;
      return;
    }
    // Once per score, so a failed write is not retried in a loop.
    const key = `${match.id}:${currentInnings}:${summary.total_runs}:${summary.wickets}:${summary.legal_balls}`;
    if (autoEndedRef.current === key) return;
    autoEndedRef.current = key;
    handleEndInnings();
    // Keyed on the score and the save lock; the handler itself changes every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    innings1Summary?.total_runs,
    innings1Summary?.legal_balls,
    innings1Summary?.wickets,
    innings2Summary?.total_runs,
    innings2Summary?.legal_balls,
    innings2Summary?.wickets,
    match?.total_overs,
    currentInnings,
    battingPlayers.length,
    busy,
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
    const newValue = !match.break_audio_enabled;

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

      toast.success(
        newValue ? "Crowd audio playing on all devices" : "Crowd audio stopped",
      );
      onBallRecorded();
    } catch (err) {
      toast.error("Failed to toggle crowd audio");
      console.error("Crowd audio toggle error:", err);
    }
  };

  const playerChip = (
    testId: string,
    role: string,
    id: string,
    detail: string,
    onStrike = false,
  ) => (
    <div
      data-testid={testId}
      className={cn(
        "min-w-0 rounded-md border p-2",
        onStrike ? "border-primary" : "border-border",
        !id && "border-dashed border-destructive",
      )}
    >
      <div className="text-xs text-muted-foreground">{role}</div>
      <div className="truncate font-semibold">{nameOf(id) ?? "Choose"}</div>
      <div className="font-display text-lg leading-tight tabular-nums">{detail}</div>
    </div>
  );

  const batterDetail = (id: string) => {
    const f = figures(id);
    return id ? `${f?.runs ?? 0} (${f?.balls_faced ?? 0})` : "\u00a0";
  };

  const playerSelect = (
    label: string,
    value: string,
    onChange: (id: string) => void,
    options: Player[],
  ) => (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label} className={cn(!value && "border-destructive")}>
        <SelectValue placeholder={label} />
      </SelectTrigger>
      <SelectContent>
        {options.map((p) => (
          <SelectItem key={p.id} value={p.id}>
            {p.name} {p.jersey_number ? `#${p.jersey_number}` : ""}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-2">
        {playerChip("striker", "Striker", strikerId, batterDetail(strikerId), true)}
        {playerChip("non-striker", "Non-striker", nonStrikerId, batterDetail(nonStrikerId))}
        {playerChip(
          "bowler",
          "Bowler",
          bowlerId,
          bowlerId
            ? `${bowling?.wickets ?? 0}-${bowling?.runs_conceded ?? 0}`
            : "\u00a0",
        )}
      </div>

      <div className="flex justify-between">
        <Button variant="ghost" size="sm" onClick={swapBatsmen} disabled={!strikerId || !nonStrikerId}>
          <RotateCcw className="mr-1 h-4 w-4" />
          Swap strike
        </Button>
        <Button variant="ghost" size="sm" onClick={() => setEditingPlayers((v) => !v)}>
          {editingPlayers ? "Done" : "Change players"}
        </Button>
      </div>

      <div className="grid gap-2 empty:hidden">
        {(editingPlayers || !strikerId) &&
          playerSelect("Select striker", strikerId, setStrikerId,
            availableBattingPlayers.filter((p) => p.id !== nonStrikerId))}
        {(editingPlayers || !nonStrikerId) &&
          playerSelect("Select non-striker", nonStrikerId, setNonStrikerId,
            availableBattingPlayers.filter((p) => p.id !== strikerId))}
        {(editingPlayers || !bowlerId) &&
          playerSelect("Select bowler", bowlerId, setBowlerId, bowlingPlayers)}
      </div>

      <div className="grid grid-cols-7 gap-1.5" role="group" aria-label="Runs off the bat">
        {[0, 1, 2, 3, 4, 5, 6].map((r) => (
          <Button
            key={r}
            variant={runs === r ? "default" : "secondary"}
            aria-pressed={runs === r}
            disabled={!offTheBat && r !== 0}
            className="h-14 px-0 font-display text-2xl"
            onClick={() => setRuns(r)}
          >
            {r}
          </Button>
        ))}
      </div>

      <div className="grid grid-cols-5 gap-1.5" role="group" aria-label="Extras">
        {EXTRAS_OPTIONS.map((e) => (
          <Button
            key={e.value}
            variant={extrasType === e.value ? "default" : "outline"}
            aria-pressed={extrasType === e.value}
            className="h-10 px-0 text-sm"
            onClick={() => chooseExtras(e.value)}
          >
            {e.label}
          </Button>
        ))}
      </div>

      {extrasType !== "none" && (
        <div className="flex items-center gap-1.5" role="group" aria-label="Extra runs">
          <span className="mr-auto text-sm text-muted-foreground">
            {isLegalDelivery ? "Runs" : "Extra runs, with the penalty"}
          </span>
          {[1, 2, 3, 4, 5].map((r) => (
            <Button
              key={r}
              variant={extrasRuns === r ? "default" : "secondary"}
              aria-pressed={extrasRuns === r}
              aria-label={`${r} extra`}
              className="h-10 w-10 px-0 font-display text-xl"
              onClick={() => setExtrasRuns(r)}
            >
              {r}
            </Button>
          ))}
        </div>
      )}

      <Button
        variant={isWicket ? "destructive" : "outline"}
        aria-pressed={isWicket}
        className="h-11 w-full font-display text-xl"
        onClick={() => setIsWicket(!isWicket)}
      >
        Wicket
      </Button>

      {isWicket && (
        <div className="grid grid-cols-2 gap-2">
          <Select
            value={wicketType === "none" ? "" : wicketType}
            onValueChange={(v) => setWicketType(v as WicketType)}
          >
            <SelectTrigger aria-label="How out">
              <SelectValue placeholder="How out?" />
            </SelectTrigger>
            <SelectContent>
              {WICKET_OPTIONS.filter((w) => w.value !== "none").map((w) => (
                <SelectItem key={w.value} value={w.value}>
                  {w.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={wicketPlayerId} onValueChange={setWicketPlayerId}>
            <SelectTrigger aria-label="Who is out">
              <SelectValue placeholder="Who is out?" />
            </SelectTrigger>
            <SelectContent>
              {[strikerId, nonStrikerId].filter(Boolean).map((id) => (
                <SelectItem key={id} value={id}>
                  {nameOf(id)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {needsReload && (
        <div role="alert" className="flex items-center justify-between gap-2 rounded-md border border-destructive p-3 text-sm">
          <span>Saved, but the score could not be reloaded.</span>
          <Button variant="outline" size="sm" onClick={() => withSaveLock(reload)}>
            Reload match
          </Button>
        </div>
      )}

      <div className="grid grid-cols-[1fr_auto] gap-2">
        <Button
          className="h-14 font-display text-2xl"
          onClick={handleSubmitBall}
          disabled={
            busy ||
            match.status !== "live" ||
            !strikerId ||
            !nonStrikerId ||
            !bowlerId
          }
        >
          <Check className="mr-2 h-5 w-5" />
          {saving ? "Saving..." : "Save ball"}
        </Button>
        <Button
          variant="secondary"
          className="h-14 font-display text-xl"
          onClick={handleUndoLastBall}
          disabled={busy || !undoBall}
        >
          <Undo2 className="mr-1 h-5 w-5" />
          Undo
        </Button>
      </div>

      <Button
        variant="ghost"
        className="w-full"
        aria-expanded={showControls}
        onClick={() => setShowControls((v) => !v)}
      >
        {showControls ? "Hide match controls" : "Match controls"}
      </Button>

      {showControls && (
        <div className="space-y-4 rounded-md bg-card p-3">
          <div className="flex flex-wrap gap-4">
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
                  <Pause className="w-3 h-3 sm:w-4 sm:h-4 text-primary" />
                ) : (
                  <Play className="w-3 h-3 sm:w-4 sm:h-4" />
                )}
                Break Mode
              </label>
            </div>

            {/* Break Audio Toggle */}
            <div className="flex items-center gap-2 sm:gap-3">
              <Switch
                checked={match.break_audio_enabled || false}
                onCheckedChange={handleToggleBreakAudio}
              />
              <label className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm whitespace-nowrap">
                {match.break_audio_enabled ? (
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
          <Button variant="outline" className="w-full" onClick={handleEndInnings} disabled={busy}>
            <Flag className="mr-2 h-4 w-4" />
            {currentInnings === 1 ? "End innings" : "End match"}
          </Button>
        </div>
      )}

      {/* Tie Dialog */}
      <AlertDialog open={showTieDialog} onOpenChange={setShowTieDialog}>
        <AlertDialogContent className="mx-2">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-base sm:text-lg">
              <Equal className="w-4 sm:w-5 h-4 sm:h-5 text-primary" />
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
              className="text-sm"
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
