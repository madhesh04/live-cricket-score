import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import type { Match, Player, BallEvent, ExtrasType, WicketType } from '@/types/cricket';
import { Undo2, Check, ArrowRight, Flag } from 'lucide-react';

interface ScoringPanelProps {
  match: Match;
  players: Player[];
  battingTeamId: string;
  bowlingTeamId: string;
  currentInnings: number;
  currentOver: number;
  ballsInOver: number;
  lastBallId?: string;
  onBallRecorded: () => void;
}

const RUNS_OPTIONS = [0, 1, 2, 3, 4, 5, 6];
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
  currentInnings,
  currentOver,
  ballsInOver,
  lastBallId,
  onBallRecorded,
}: ScoringPanelProps) {
  const [strikerId, setStrikerId] = useState<string>('');
  const [nonStrikerId, setNonStrikerId] = useState<string>('');
  const [bowlerId, setBowlerId] = useState<string>('');
  const [runs, setRuns] = useState(0);
  const [extrasType, setExtrasType] = useState<ExtrasType>('none');
  const [extrasRuns, setExtrasRuns] = useState(0);
  const [isWicket, setIsWicket] = useState(false);
  const [wicketType, setWicketType] = useState<WicketType>('none');
  const [wicketPlayerId, setWicketPlayerId] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);

  const battingPlayers = players.filter(p => p.team_id === battingTeamId);
  const bowlingPlayers = players.filter(p => p.team_id === bowlingTeamId);

  const isLegalDelivery = extrasType !== 'wide' && extrasType !== 'no_ball';
  const nextBallNumber = isLegalDelivery 
    ? (ballsInOver % 6) + 1 
    : ballsInOver % 6 || 6;
  const nextOver = ballsInOver >= 6 && isLegalDelivery ? currentOver + 1 : currentOver;

  const resetBallState = useCallback(() => {
    setRuns(0);
    setExtrasType('none');
    setExtrasRuns(0);
    setIsWicket(false);
    setWicketType('none');
    setWicketPlayerId('');
  }, []);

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
        is_boundary_four: runs === 4 && extrasType === 'none',
        is_boundary_six: runs === 6 && extrasType === 'none',
      };

      const { error } = await supabase.from('ball_events').insert(ballEvent);

      if (error) throw error;

      toast.success(`Ball recorded: ${runs} run(s)${isWicket ? ' - WICKET!' : ''}`);
      resetBallState();

      // Rotate strike on odd runs
      if ((runs + extrasRuns) % 2 === 1) {
        const temp = strikerId;
        setStrikerId(nonStrikerId);
        setNonStrikerId(temp);
      }

      // Rotate strike at end of over
      if (isLegalDelivery && (ballsInOver % 6) + 1 === 6) {
        const temp = strikerId;
        setStrikerId(nonStrikerId);
        setNonStrikerId(temp);
      }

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
      // End match
      await supabase
        .from('matches')
        .update({ status: 'completed' })
        .eq('id', match.id);
      toast.success('Match completed!');
    } else {
      // Move to second innings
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
      <h2 className="font-display text-2xl font-bold">Scoring Panel</h2>

      {/* Player Selection */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="space-y-2">
          <label className="text-sm font-medium">Striker *</label>
          <Select value={strikerId} onValueChange={setStrikerId}>
            <SelectTrigger>
              <SelectValue placeholder="Select striker" />
            </SelectTrigger>
            <SelectContent>
              {battingPlayers.map(p => (
                <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Non-Striker *</label>
          <Select value={nonStrikerId} onValueChange={setNonStrikerId}>
            <SelectTrigger>
              <SelectValue placeholder="Select non-striker" />
            </SelectTrigger>
            <SelectContent>
              {battingPlayers.filter(p => p.id !== strikerId).map(p => (
                <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Bowler *</label>
          <Select value={bowlerId} onValueChange={setBowlerId}>
            <SelectTrigger>
              <SelectValue placeholder="Select bowler" />
            </SelectTrigger>
            <SelectContent>
              {bowlingPlayers.map(p => (
                <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Runs Selection */}
      <div className="space-y-2">
        <label className="text-sm font-medium">Runs</label>
        <div className="flex gap-2 flex-wrap">
          {RUNS_OPTIONS.map(r => (
            <Button
              key={r}
              variant={runs === r ? 'default' : 'secondary'}
              size="lg"
              className={`score-btn w-14 h-14 text-xl ${
                r === 4 ? 'border-boundary-four' : r === 6 ? 'border-boundary-six' : ''
              }`}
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
          <label className="text-sm font-medium">Extras</label>
          <Select value={extrasType} onValueChange={(v) => setExtrasType(v as ExtrasType)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {EXTRAS_OPTIONS.map(e => (
                <SelectItem key={e.value} value={e.value}>{e.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {extrasType !== 'none' && (
          <div className="space-y-2">
            <label className="text-sm font-medium">Extra Runs</label>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map(r => (
                <Button
                  key={r}
                  variant={extrasRuns === r ? 'default' : 'secondary'}
                  size="sm"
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
        <div className="flex items-center gap-4">
          <Button
            variant={isWicket ? 'destructive' : 'secondary'}
            size="lg"
            className="score-btn"
            onClick={() => setIsWicket(!isWicket)}
          >
            {isWicket ? '🏏 WICKET!' : 'Wicket?'}
          </Button>
        </div>

        {isWicket && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-destructive/10 rounded-lg border border-destructive/30">
            <div className="space-y-2">
              <label className="text-sm font-medium">Wicket Type</label>
              <Select value={wicketType} onValueChange={(v) => setWicketType(v as WicketType)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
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
                <SelectContent>
                  <SelectItem value={strikerId}>
                    {battingPlayers.find(p => p.id === strikerId)?.name || 'Striker'}
                  </SelectItem>
                  <SelectItem value={nonStrikerId}>
                    {battingPlayers.find(p => p.id === nonStrikerId)?.name || 'Non-Striker'}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="flex flex-wrap gap-3 pt-4 border-t border-border">
        <Button
          size="lg"
          className="score-btn flex-1"
          onClick={handleSubmitBall}
          disabled={submitting || !strikerId || !nonStrikerId || !bowlerId}
        >
          <Check className="w-5 h-5 mr-2" />
          Submit Ball
        </Button>

        <Button
          variant="secondary"
          size="lg"
          onClick={handleUndoLastBall}
          disabled={!lastBallId}
        >
          <Undo2 className="w-5 h-5 mr-2" />
          Undo
        </Button>

        <Button
          variant="secondary"
          size="lg"
          onClick={handleEndInnings}
        >
          <Flag className="w-5 h-5 mr-2" />
          {currentInnings === 1 ? 'End Innings' : 'End Match'}
        </Button>
      </div>

      {/* Ball Info */}
      <div className="text-sm text-muted-foreground">
        <span className="font-display">
          Over {currentOver + 1}.{ballsInOver % 6 + 1}
        </span>
        {!isLegalDelivery && (
          <span className="ml-2 text-amber-500">(No ball / Wide - doesn't count)</span>
        )}
      </div>
    </div>
  );
}
