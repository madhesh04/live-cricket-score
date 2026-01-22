import { useState, useCallback, useEffect, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import type { Match, Player, ExtrasType, WicketType, BallEvent } from '@/types/cricket';
import { Undo2, Check, Flag, RotateCcw, Circle, Zap } from 'lucide-react';
import { cn } from '@/lib/utils';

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
}

const EXTRAS_OPTIONS: { value: ExtrasType; label: string }[] = [
  { value: 'none', label: 'None' },
  { value: 'wide', label: 'Wide' },
  { value: 'no_ball', label: 'No Ball' },
  { value: 'bye', label: 'Bye' },
  { value: 'leg_bye', label: 'Leg Bye' },
];

const WICKET_OPTIONS: { value: WicketType; label: string }[] = [
  { value: 'none', label: 'Not Out' },
  { value: 'bowled', label: 'Bowled' },
  { value: 'caught', label: 'Caught' },
  { value: 'lbw', label: 'LBW' },
  { value: 'run_out', label: 'Run Out' },
  { value: 'stumped', label: 'Stumped' },
  { value: 'hit_wicket', label: 'Hit Wicket' },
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
}: ScoringPanelProps) {
  const [strikerId, setStrikerId] = useState<string>('');
  const [nonStrikerId, setNonStrikerId] = useState<string>('');
  const [bowlerId, setBowlerId] = useState<string>('');
  const [runs, setRuns] = useState(0);
  const [isBoundaryFour, setIsBoundaryFour] = useState(false);
  const [isBoundarySix, setIsBoundarySix] = useState(false);
  const [isDotBall, setIsDotBall] = useState(false);
  const [extrasType, setExtrasType] = useState<ExtrasType>('none');
  const [extrasRuns, setExtrasRuns] = useState(0);
  const [isWicket, setIsWicket] = useState(false);
  const [wicketType, setWicketType] = useState<WicketType>('none');
  const [wicketPlayerId, setWicketPlayerId] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);

  const battingPlayers = players.filter(p => p.team_id === battingTeamId);
  const bowlingPlayers = players.filter(p => p.team_id === bowlingTeamId);

  const dismissedSet = new Set(dismissedBatsmanIds);
  const availableBattingPlayers = battingPlayers.filter(p => !dismissedSet.has(p.id));

  const isLegalDelivery = extrasType !== 'wide' && extrasType !== 'no_ball';

  const lastAppliedBallIdRef = useRef<string | null>(null);

  // Auto-populate striker/non-striker/bowler for the *next* ball whenever a new ball is recorded.
  // Key rule: don't make the scorer re-select every time.
  useEffect(() => {
    if (!lastBallEvent?.id) return;
    if (lastAppliedBallIdRef.current === lastBallEvent.id) return;

    const lastTotalRuns = lastBallEvent.runs + lastBallEvent.extras_runs;
    const wasLegalDelivery = lastBallEvent.is_legal_delivery;
    const wasWide = lastBallEvent.extras_type === 'wide';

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
    const dismissedId = lastBallEvent.is_wicket ? lastBallEvent.wicket_player_id : null;
    if (dismissedId && dismissedId === nextStriker) nextStriker = '';
    if (dismissedId && dismissedId === nextNonStriker) nextNonStriker = '';

    setStrikerId(nextStriker || '');
    setNonStrikerId(nextNonStriker || '');
    // Force bowler re-selection at the start of a new over.
    setBowlerId(wasEndOfOver ? '' : (lastBallEvent.bowler_id || ''));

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
    setExtrasType('none');
    setExtrasRuns(0);
    setIsWicket(false);
    setWicketType('none');
    setWicketPlayerId('');
  }, []);

  const swapBatsmen = useCallback(() => {
    const temp = strikerId;
    setStrikerId(nonStrikerId);
    setNonStrikerId(temp);
  }, [strikerId, nonStrikerId]);

  const handleSubmitBall = async () => {
    if (!strikerId || !nonStrikerId || !bowlerId) {
      toast.error('Please select striker, non-striker, and bowler');
      return;
    }

    if (strikerId === nonStrikerId) {
      toast.error('Striker and non-striker must be different');
      return;
    }

    if (isWicket && !wicketPlayerId) {
      toast.error('Please select the dismissed batsman');
      return;
    }

    setSubmitting(true);

    try {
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
        extras_runs: extrasType !== 'none' ? (extrasRuns || 1) : 0,
        is_wicket: isWicket,
        wicket_type: isWicket ? wicketType : 'none',
        wicket_player_id: isWicket ? wicketPlayerId : null,
        is_legal_delivery: isLegalDelivery,
        is_boundary_four: isBoundaryFour || (runs === 4 && extrasType === 'none'),
        is_boundary_six: isBoundarySix || (runs === 6 && extrasType === 'none'),
      };

      const { error } = await supabase.from('ball_events').insert(ballEvent);

      if (error) throw error;

      // Show appropriate toast
      let message = '';
      if (isDotBall) message = 'DOT BALL! 🔴';
      else if (isBoundaryFour) message = 'FOUR! 🟢';
      else if (isBoundarySix) message = 'SIX! 🟣';
      else if (isWicket) message = 'WICKET! 🏏';
      else message = `${runs} run(s) recorded`;
      
      toast.success(message);

      // Calculate total runs for rotation
      const totalRuns = runs + (extrasType !== 'none' ? extrasRuns : 0);
      const isEndOfOver = isLegalDelivery && (ballsInOver % 6) + 1 === 6;
      
      // Rotate strike on odd runs.
      // User requirement: WIDE balls must NOT trigger any auto swapping.
      const shouldSwapForRuns = extrasType !== 'wide' && totalRuns % 2 === 1;
      
      // Rotate at end of over (cancels out if already swapped for odd runs)
      if (shouldSwapForRuns !== isEndOfOver) {
        swapBatsmen();
      } else if (shouldSwapForRuns && isEndOfOver) {
        // Both conditions true - they cancel out, no swap needed
      }

      // If wicket, clear the dismissed batsman
      if (isWicket) {
        if (wicketPlayerId === strikerId) {
          setStrikerId('');
        } else if (wicketPlayerId === nonStrikerId) {
          setNonStrikerId('');
        }
      }

      // If over completed, force selection of a (potentially new) bowler.
      if (isEndOfOver) {
        setBowlerId('');
      }

      resetBallState();
      onBallRecorded();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to record ball');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUndoLastBall = async () => {
    if (!lastBallId) {
      toast.error('No ball to undo');
      return;
    }

    try {
      const { error } = await supabase
        .from('ball_events')
        .update({ is_deleted: true })
        .eq('id', lastBallId);

      if (error) throw error;

      toast.success('Last ball undone');
      onBallRecorded();
    } catch (err) {
      toast.error('Failed to undo ball');
    }
  };

  const handleEndInnings = async () => {
    if (currentInnings >= 2) {
      await supabase
        .from('matches')
        .update({ status: 'completed' })
        .eq('id', match.id);
      toast.success('Match completed!');
    } else {
      await supabase
        .from('matches')
        .update({ current_innings: 2 })
        .eq('id', match.id);
      setStrikerId('');
      setNonStrikerId('');
      setBowlerId('');
      toast.success('Second innings started');
    }
    onBallRecorded();
  };

  return (
    <div className="admin-panel p-6 space-y-6">
      {/* Header with Over Info */}
      <div className="flex items-center justify-between">
        <h2 className="font-display text-2xl font-bold">Scoring Panel</h2>
        <Badge variant="outline" className="font-display text-lg px-4 py-2">
          Over {currentOver + 1}.{ballsInOver % 6}
        </Badge>
      </div>

      {/* Current Ball Info Card */}
      <Card className="bg-primary/5 border-primary/20">
        <CardContent className="py-4">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Next Ball:</span>
            <span className="font-display font-bold text-lg">
              {currentOver}.{(ballsInOver % 6) + 1}
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Player Selection - Required for EVERY ball */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-medium text-sm text-muted-foreground uppercase tracking-wide">
            Select Players for This Ball
          </h3>
          <Button
            variant="ghost"
            size="sm"
            onClick={swapBatsmen}
            disabled={!strikerId || !nonStrikerId}
            className="text-primary"
          >
            <RotateCcw className="w-4 h-4 mr-1" />
            Swap Batsmen
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-4">
          {/* Striker */}
          <div className="space-y-2">
            <label className="text-sm font-medium flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-primary" />
              Striker (On Strike) *
            </label>
            <Select value={strikerId} onValueChange={setStrikerId}>
              <SelectTrigger className={cn(!strikerId && 'border-destructive')}>
                <SelectValue placeholder="Select striker" />
              </SelectTrigger>
              <SelectContent className="bg-popover">
                {availableBattingPlayers.filter(p => p.id !== nonStrikerId).map(p => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name} {p.jersey_number ? `#${p.jersey_number}` : ''}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Non-Striker */}
          <div className="space-y-2">
            <label className="text-sm font-medium flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-muted-foreground" />
              Non-Striker *
            </label>
            <Select value={nonStrikerId} onValueChange={setNonStrikerId}>
              <SelectTrigger className={cn(!nonStrikerId && 'border-destructive')}>
                <SelectValue placeholder="Select non-striker" />
              </SelectTrigger>
              <SelectContent className="bg-popover">
                {availableBattingPlayers.filter(p => p.id !== strikerId).map(p => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name} {p.jersey_number ? `#${p.jersey_number}` : ''}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Bowler */}
          <div className="space-y-2">
            <label className="text-sm font-medium flex items-center gap-2">
              <Zap className="w-3 h-3 text-amber-500" />
              Bowler *
            </label>
            <Select value={bowlerId} onValueChange={setBowlerId}>
              <SelectTrigger className={cn(!bowlerId && 'border-destructive')}>
                <SelectValue placeholder="Select bowler" />
              </SelectTrigger>
              <SelectContent className="bg-popover">
                {bowlingPlayers.map(p => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name} {p.jersey_number ? `#${p.jersey_number}` : ''}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Quick Actions - Boundary, Six, Dot Ball */}
      <div className="space-y-2">
        <h3 className="font-medium text-sm text-muted-foreground uppercase tracking-wide">
          Quick Actions
        </h3>
        <div className="grid grid-cols-3 gap-3">
          <Button
            variant={isDotBall ? 'default' : 'outline'}
            size="lg"
            className={cn(
              'h-16 flex flex-col gap-1',
              isDotBall && 'bg-slate-600 hover:bg-slate-700 border-slate-500'
            )}
            onClick={() => setIsDotBall(!isDotBall)}
          >
            <Circle className="w-5 h-5" />
            <span className="text-xs">Dot Ball</span>
          </Button>

          <Button
            variant={isBoundaryFour ? 'default' : 'outline'}
            size="lg"
            className={cn(
              'h-16 flex flex-col gap-1',
              isBoundaryFour && 'bg-boundary-four hover:bg-boundary-four/90 border-boundary-four'
            )}
            onClick={() => setIsBoundaryFour(!isBoundaryFour)}
          >
            <span className="font-display text-xl font-bold">4</span>
            <span className="text-xs">Boundary</span>
          </Button>

          <Button
            variant={isBoundarySix ? 'default' : 'outline'}
            size="lg"
            className={cn(
              'h-16 flex flex-col gap-1',
              isBoundarySix && 'bg-boundary-six hover:bg-boundary-six/90 border-boundary-six'
            )}
            onClick={() => setIsBoundarySix(!isBoundarySix)}
          >
            <span className="font-display text-xl font-bold">6</span>
            <span className="text-xs">Sixer</span>
          </Button>
        </div>
      </div>

      {/* Runs Selection */}
      <div className="space-y-2">
        <h3 className="font-medium text-sm text-muted-foreground uppercase tracking-wide">
          Runs Scored
        </h3>
        <div className="flex gap-2 flex-wrap">
          {[0, 1, 2, 3, 4, 5, 6].map(r => (
            <Button
              key={r}
              variant={runs === r ? 'default' : 'secondary'}
              size="lg"
              className={cn(
                'w-12 h-12 text-lg font-display',
                runs === r && r === 4 && 'bg-boundary-four hover:bg-boundary-four/90',
                runs === r && r === 6 && 'bg-boundary-six hover:bg-boundary-six/90',
                runs === r && r === 0 && 'bg-slate-600 hover:bg-slate-700'
              )}
              onClick={() => setRuns(r)}
            >
              {r}
            </Button>
          ))}
        </div>
      </div>

      {/* Extras */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <h3 className="font-medium text-sm text-muted-foreground uppercase tracking-wide">
            Extras
          </h3>
          <Select value={extrasType} onValueChange={(v) => setExtrasType(v as ExtrasType)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-popover">
              {EXTRAS_OPTIONS.map(e => (
                <SelectItem key={e.value} value={e.value}>{e.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {extrasType !== 'none' && (
          <div className="space-y-2">
            <h3 className="font-medium text-sm text-muted-foreground uppercase tracking-wide">
              Extra Runs
            </h3>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map(r => (
                <Button
                  key={r}
                  variant={extrasRuns === r ? 'default' : 'secondary'}
                  size="sm"
                  className="w-10 h-10"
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
      <div className="space-y-4">
        <Button
          variant={isWicket ? 'destructive' : 'outline'}
          size="lg"
          className="w-full h-14 text-lg"
          onClick={() => setIsWicket(!isWicket)}
        >
          {isWicket ? '🏏 WICKET!' : 'Wicket?'}
        </Button>

        {isWicket && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-destructive/10 rounded-lg border border-destructive/30">
            <div className="space-y-2">
              <label className="text-sm font-medium">Wicket Type</label>
              <Select value={wicketType} onValueChange={(v) => setWicketType(v as WicketType)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-popover">
                  {WICKET_OPTIONS.filter(w => w.value !== 'none').map(w => (
                    <SelectItem key={w.value} value={w.value}>{w.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Dismissed Batsman</label>
              <Select value={wicketPlayerId} onValueChange={setWicketPlayerId}>
                <SelectTrigger>
                  <SelectValue placeholder="Who is out?" />
                </SelectTrigger>
                <SelectContent className="bg-popover">
                  {strikerId && (
                    <SelectItem value={strikerId}>
                      {battingPlayers.find(p => p.id === strikerId)?.name || 'Striker'}
                    </SelectItem>
                  )}
                  {nonStrikerId && (
                    <SelectItem value={nonStrikerId}>
                      {battingPlayers.find(p => p.id === nonStrikerId)?.name || 'Non-Striker'}
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>
          </div>
        )}
      </div>

      {/* Submit Actions */}
      <div className="flex flex-wrap gap-3 pt-4 border-t border-border">
        <Button
          size="lg"
          className="flex-1 h-14 text-lg"
          onClick={handleSubmitBall}
          disabled={submitting || !strikerId || !nonStrikerId || !bowlerId}
        >
          <Check className="w-5 h-5 mr-2" />
          Submit Ball
        </Button>

        <Button
          variant="secondary"
          size="lg"
          className="h-14"
          onClick={handleUndoLastBall}
          disabled={!lastBallId}
        >
          <Undo2 className="w-5 h-5 mr-2" />
          Undo
        </Button>

        <Button
          variant="secondary"
          size="lg"
          className="h-14"
          onClick={handleEndInnings}
        >
          <Flag className="w-5 h-5 mr-2" />
          {currentInnings === 1 ? 'End Innings' : 'End Match'}
        </Button>
      </div>

      {/* Status Info */}
      {!isLegalDelivery && (
        <div className="text-sm text-amber-500 bg-amber-500/10 p-3 rounded-lg">
          ⚠️ {extrasType === 'wide' ? 'Wide' : 'No Ball'} - This delivery won't count towards the over
        </div>
      )}

      {/* Auto-rotation info */}
      <div className="text-xs text-muted-foreground space-y-1">
        <p>✓ Strike rotates automatically on odd runs</p>
        <p>✓ Strike rotates automatically at end of over</p>
        <p>✓ Dismissed batsman is cleared for new selection</p>
      </div>
    </div>
  );
}
