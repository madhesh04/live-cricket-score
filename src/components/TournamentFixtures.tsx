import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Play, Trophy, Clock, CheckCircle, Trash2 } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import type { Team, Match } from '@/types/cricket';

interface TournamentFixturesProps {
  tournamentId: string;
  teams: Team[];
  matches: Match[];
  onMatchStart: (matchId: string, tossWinner: string, decision: 'bat' | 'bowl') => void;
  onMatchDelete: (matchId: string) => void;
}

export function TournamentFixtures({
  tournamentId,
  teams,
  matches,
  onMatchStart,
  onMatchDelete,
}: TournamentFixturesProps) {
  // Group matches by status
  const scheduledMatches = matches.filter(m => m.status === 'scheduled');
  const liveMatches = matches.filter(m => m.status === 'live');
  const completedMatches = matches.filter(m => m.status === 'completed');

  const getTeamName = (teamId: string) => {
    return teams.find(t => t.id === teamId)?.short_name || 'Unknown';
  };

  const getTeamFullName = (teamId: string) => {
    return teams.find(t => t.id === teamId)?.name || 'Unknown';
  };

  return (
    <div className="space-y-6">
      {/* Live Matches */}
      {liveMatches.length > 0 && (
        <div className="space-y-4">
          <h3 className="font-display text-lg font-bold flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-live animate-pulse" />
            Live Matches
          </h3>
          <div className="grid gap-4">
            {liveMatches.map(match => (
              <FixtureCard
                key={match.id}
                match={match}
                teamAName={getTeamName(match.team_a_id)}
                teamBName={getTeamName(match.team_b_id)}
                teamAFullName={getTeamFullName(match.team_a_id)}
                teamBFullName={getTeamFullName(match.team_b_id)}
                status="live"
                onStart={onMatchStart}
                onDelete={onMatchDelete}
              />
            ))}
          </div>
        </div>
      )}

      {/* Scheduled Matches */}
      {scheduledMatches.length > 0 && (
        <div className="space-y-4">
          <h3 className="font-display text-lg font-bold flex items-center gap-2">
            <Clock className="w-4 h-4 text-muted-foreground" />
            Scheduled Matches ({scheduledMatches.length})
          </h3>
          <div className="grid gap-4">
            {scheduledMatches.map(match => (
              <FixtureCard
                key={match.id}
                match={match}
                teamAName={getTeamName(match.team_a_id)}
                teamBName={getTeamName(match.team_b_id)}
                teamAFullName={getTeamFullName(match.team_a_id)}
                teamBFullName={getTeamFullName(match.team_b_id)}
                status="scheduled"
                onStart={onMatchStart}
                onDelete={onMatchDelete}
              />
            ))}
          </div>
        </div>
      )}

      {/* Completed Matches */}
      {completedMatches.length > 0 && (
        <div className="space-y-4">
          <h3 className="font-display text-lg font-bold flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-primary" />
            Completed Matches ({completedMatches.length})
          </h3>
          <div className="grid gap-4">
            {completedMatches.map(match => {
              const winner = match.winner_team_id ? getTeamName(match.winner_team_id) : null;
              return (
                <FixtureCard
                  key={match.id}
                  match={match}
                  teamAName={getTeamName(match.team_a_id)}
                  teamBName={getTeamName(match.team_b_id)}
                  teamAFullName={getTeamFullName(match.team_a_id)}
                  teamBFullName={getTeamFullName(match.team_b_id)}
                  status="completed"
                  winner={winner}
                  onStart={onMatchStart}
                  onDelete={onMatchDelete}
                />
              );
            })}
          </div>
        </div>
      )}

      {matches.length === 0 && (
        <Card>
          <CardContent className="flex items-center justify-center py-12">
            <div className="text-center">
              <Trophy className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">No fixtures generated yet</p>
              <p className="text-sm text-muted-foreground mt-1">
                Fixtures are automatically created when you create a tournament
              </p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

interface FixtureCardProps {
  match: Match;
  teamAName: string;
  teamBName: string;
  teamAFullName: string;
  teamBFullName: string;
  status: 'scheduled' | 'live' | 'completed';
  winner?: string | null;
  onStart: (matchId: string, tossWinner: string, decision: 'bat' | 'bowl') => void;
  onDelete: (matchId: string) => void;
}

function FixtureCard({
  match,
  teamAName,
  teamBName,
  teamAFullName,
  teamBFullName,
  status,
  winner,
  onStart,
  onDelete,
}: FixtureCardProps) {
  const [tossWinner, setTossWinner] = useState('');
  const [tossDecision, setTossDecision] = useState<'bat' | 'bowl'>('bat');

  const getStatusBadge = () => {
    switch (status) {
      case 'live':
        return <Badge className="bg-live text-white">Live</Badge>;
      case 'completed':
        return <Badge variant="secondary">Completed</Badge>;
      default:
        return <Badge variant="outline">Scheduled</Badge>;
    }
  };

  return (
    <Card className={`${status === 'live' ? 'border-live/50 bg-live/5' : ''}`}>
      <CardContent className="pt-4">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-4">
            <div className="text-center">
              <div className="font-display font-bold text-lg">
                {teamAName} vs {teamBName}
              </div>
              <div className="text-sm text-muted-foreground">
                {match.venue && `${match.venue} • `}{match.total_overs} Overs
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {getStatusBadge()}
            {status === 'completed' && winner && (
              <Badge className="bg-secondary text-secondary-foreground">
                <Trophy className="w-3 h-3 mr-1" />
                {winner} Won
              </Badge>
            )}
          </div>
        </div>

        {status === 'scheduled' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-border">
            <div className="space-y-2">
              <label className="text-sm font-medium">Toss Winner</label>
              <Select value={tossWinner} onValueChange={setTossWinner}>
                <SelectTrigger>
                  <SelectValue placeholder="Who won the toss?" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={match.team_a_id}>{teamAFullName}</SelectItem>
                  <SelectItem value={match.team_b_id}>{teamBFullName}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Elected to</label>
              <Select value={tossDecision} onValueChange={(v) => setTossDecision(v as 'bat' | 'bowl')}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="bat">Bat First</SelectItem>
                  <SelectItem value="bowl">Bowl First</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-end gap-2">
              <Button
                className="flex-1"
                onClick={() => onStart(match.id, tossWinner, tossDecision)}
                disabled={!tossWinner}
              >
                <Play className="w-4 h-4 mr-2" /> Start Match
              </Button>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive hover:bg-destructive/10">
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete Match?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This will permanently delete the match between {teamAFullName} and {teamBFullName}.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                      onClick={() => onDelete(match.id)}
                    >
                      Delete
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </div>
        )}

        {status === 'live' && (
          <div className="pt-4 border-t border-border">
            <Button onClick={() => onStart(match.id, '', 'bat')}>
              <Play className="w-4 h-4 mr-2" /> Continue Scoring
            </Button>
          </div>
        )}

        {status === 'completed' && (
          <div className="pt-4 border-t border-border flex justify-end">
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive hover:bg-destructive/10">
                  <Trash2 className="w-4 h-4 mr-2" /> Delete
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete Completed Match?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will permanently delete the match and all its data. This action cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    onClick={() => onDelete(match.id)}
                  >
                    Delete
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        )}
      </CardContent>
    </Card>
  );
}