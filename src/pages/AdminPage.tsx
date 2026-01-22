import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useMatch } from '@/hooks/useMatch';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScoringPanel } from '@/components/ScoringPanel';
import { LiveScoreCard } from '@/components/LiveScoreCard';
import { BallByBall } from '@/components/BallByBall';
import { MatchSummaryModal } from '@/components/MatchSummaryModal';
import { toast } from 'sonner';
import { ArrowLeft, Plus, Users, Trophy, Play, Loader2, Trash2, Zap, History, Equal, Eye } from 'lucide-react';
import type { Team, Player, Match, PlayerRole } from '@/types/cricket';

export default function AdminPage() {
  const navigate = useNavigate();
  const { isAuthenticated, loading: authLoading } = useAuth();
  
  const [teams, setTeams] = useState<Team[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeMatch, setActiveMatch] = useState<string | null>(null);
  const [selectedHistoryMatch, setSelectedHistoryMatch] = useState<Match | null>(null);

  // Form states
  const [newTeamName, setNewTeamName] = useState('');
  const [newTeamShort, setNewTeamShort] = useState('');
  const [newPlayerName, setNewPlayerName] = useState('');
  const [newPlayerTeam, setNewPlayerTeam] = useState('');
  const [newPlayerRole, setNewPlayerRole] = useState<PlayerRole>('batsman');
  const [newPlayerJersey, setNewPlayerJersey] = useState('');

  // Match form
  const [matchTeamA, setMatchTeamA] = useState('');
  const [matchTeamB, setMatchTeamB] = useState('');
  const [matchOvers, setMatchOvers] = useState('20');
  const [matchVenue, setMatchVenue] = useState('');

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate('/auth');
    }
  }, [authLoading, isAuthenticated, navigate]);

  useEffect(() => {
    if (isAuthenticated) {
      fetchData();
    }
  }, [isAuthenticated]);

  const fetchData = async () => {
    setLoading(true);
    const [teamsRes, playersRes, matchesRes] = await Promise.all([
      supabase.from('teams').select('*').order('name'),
      supabase.from('players').select('*').order('name'),
      supabase.from('matches').select('*').order('created_at', { ascending: false }),
    ]);
    
    setTeams((teamsRes.data || []) as Team[]);
    setPlayers((playersRes.data || []) as Player[]);
    setMatches((matchesRes.data || []) as Match[]);
    setLoading(false);
  };

  const handleCreateTeam = async () => {
    if (!newTeamName.trim() || !newTeamShort.trim()) {
      toast.error('Please enter team name and short name');
      return;
    }

    const { error } = await supabase.from('teams').insert({
      name: newTeamName.trim(),
      short_name: newTeamShort.trim().toUpperCase(),
    });

    if (error) {
      toast.error(error.message);
      return;
    }

    toast.success('Team created!');
    setNewTeamName('');
    setNewTeamShort('');
    fetchData();
  };

  const handleCreatePlayer = async () => {
    if (!newPlayerName.trim() || !newPlayerTeam) {
      toast.error('Please enter player name and select team');
      return;
    }

    const { error } = await supabase.from('players').insert({
      name: newPlayerName.trim(),
      team_id: newPlayerTeam,
      role: newPlayerRole,
      jersey_number: newPlayerJersey ? parseInt(newPlayerJersey) : null,
    });

    if (error) {
      toast.error(error.message);
      return;
    }

    toast.success('Player added!');
    setNewPlayerName('');
    setNewPlayerJersey('');
    fetchData();
  };

  const handleCreateMatch = async () => {
    if (!matchTeamA || !matchTeamB) {
      toast.error('Please select both teams');
      return;
    }
    if (matchTeamA === matchTeamB) {
      toast.error('Teams must be different');
      return;
    }

    const { error } = await supabase.from('matches').insert({
      team_a_id: matchTeamA,
      team_b_id: matchTeamB,
      total_overs: parseInt(matchOvers) || 20,
      venue: matchVenue.trim() || null,
      status: 'scheduled',
    });

    if (error) {
      toast.error(error.message);
      return;
    }

    toast.success('Match created!');
    setMatchTeamA('');
    setMatchTeamB('');
    setMatchVenue('');
    fetchData();
  };

  const handleStartMatch = async (matchId: string, tossWinnerId: string, tossDecision: 'bat' | 'bowl') => {
    const { error } = await supabase.from('matches').update({
      status: 'live',
      toss_winner_id: tossWinnerId,
      toss_decision: tossDecision,
      current_innings: 1,
    }).eq('id', matchId);

    if (error) {
      toast.error(error.message);
      return;
    }

    toast.success('Match started!');
    setActiveMatch(matchId);
    fetchData();
  };

  const handleDeleteTeam = async (teamId: string) => {
    const teamPlayers = players.filter(p => p.team_id === teamId);
    const teamMatches = matches.filter(m => m.team_a_id === teamId || m.team_b_id === teamId);
    
    if (teamPlayers.length > 0 || teamMatches.length > 0) {
      toast.error('Cannot delete team with players or matches');
      return;
    }

    const { error } = await supabase.from('teams').delete().eq('id', teamId);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success('Team deleted');
    fetchData();
  };

  const handleDeletePlayer = async (playerId: string) => {
    const { error } = await supabase.from('players').delete().eq('id', playerId);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success('Player deleted');
    fetchData();
  };

  const handleDeleteMatch = async (matchId: string) => {
    // Delete ball events first
    await supabase.from('ball_events').delete().eq('match_id', matchId);
    
    const { error } = await supabase.from('matches').delete().eq('id', matchId);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success('Match deleted');
    fetchData();
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-12 h-12 animate-spin text-primary" />
      </div>
    );
  }

  const liveMatches = matches.filter(m => m.status === 'live' && !m.is_super_over);
  const superOverMatches = matches.filter(m => m.status === 'live' && m.is_super_over);
  const scheduledMatches = matches.filter(m => m.status === 'scheduled');
  const completedMatches = matches.filter(m => m.status === 'completed');

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card/50 sticky top-0 z-10">
        <div className="container py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => navigate('/')}>
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <h1 className="font-display text-2xl font-bold">Admin Panel</h1>
          </div>
        </div>
      </header>

      <main className="container py-6">
        {/* Active Scoring Session */}
        {activeMatch && (
          <ActiveScoringSession
            matchId={activeMatch}
            teams={teams}
            allPlayers={players}
            onClose={() => setActiveMatch(null)}
            onRefresh={fetchData}
          />
        )}

        {!activeMatch && (
          <Tabs defaultValue="matches" className="space-y-6">
            <TabsList className="grid w-full max-w-md grid-cols-3">
              <TabsTrigger value="matches">Matches</TabsTrigger>
              <TabsTrigger value="teams">Teams</TabsTrigger>
              <TabsTrigger value="players">Players</TabsTrigger>
            </TabsList>

            {/* Matches Tab */}
            <TabsContent value="matches" className="space-y-6">
              {/* Create Match */}
              <Card className="admin-panel">
                <CardHeader>
                  <CardTitle className="font-display text-xl flex items-center gap-2">
                    <Trophy className="w-5 h-5 text-primary" />
                    Create New Match
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Team A</label>
                      <Select value={matchTeamA} onValueChange={setMatchTeamA}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select team" />
                        </SelectTrigger>
                        <SelectContent>
                          {teams.map(t => (
                            <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Team B</label>
                      <Select value={matchTeamB} onValueChange={setMatchTeamB}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select team" />
                        </SelectTrigger>
                        <SelectContent>
                          {teams.filter(t => t.id !== matchTeamA).map(t => (
                            <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Overs</label>
                      <div className="flex gap-2">
                        <Select value={['5', '10', '20', '50'].includes(matchOvers) ? matchOvers : 'custom'} onValueChange={(val) => {
                          if (val === 'custom') {
                            setMatchOvers('');
                          } else {
                            setMatchOvers(val);
                          }
                        }}>
                          <SelectTrigger className="flex-1">
                            <SelectValue placeholder="Select overs" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="5">5 Overs</SelectItem>
                            <SelectItem value="10">10 Overs</SelectItem>
                            <SelectItem value="20">20 Overs (T20)</SelectItem>
                            <SelectItem value="50">50 Overs (ODI)</SelectItem>
                            <SelectItem value="custom">Custom</SelectItem>
                          </SelectContent>
                        </Select>
                        {!['5', '10', '20', '50'].includes(matchOvers) && (
                          <Input
                            type="number"
                            min="1"
                            max="100"
                            placeholder="Overs"
                            className="w-24"
                            value={matchOvers}
                            onChange={(e) => setMatchOvers(e.target.value)}
                          />
                        )}
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Venue</label>
                      <Input
                        placeholder="Stadium name"
                        value={matchVenue}
                        onChange={(e) => setMatchVenue(e.target.value)}
                      />
                    </div>
                  </div>
                  <Button onClick={handleCreateMatch} disabled={teams.length < 2}>
                    <Plus className="w-4 h-4 mr-2" /> Create Match
                  </Button>
                  {teams.length < 2 && (
                    <p className="text-sm text-muted-foreground">Create at least 2 teams first</p>
                  )}
                </CardContent>
              </Card>

              {/* Live Matches */}
              {liveMatches.length > 0 && (
                <div className="space-y-4">
                  <h2 className="font-display text-xl font-bold flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-live animate-pulse" />
                    Live Matches
                  </h2>
                  {liveMatches.map(match => {
                    const teamA = teams.find(t => t.id === match.team_a_id);
                    const teamB = teams.find(t => t.id === match.team_b_id);
                    return (
                      <Card key={match.id} className="score-card">
                        <CardContent className="pt-4">
                          <div className="flex items-center justify-between">
                            <div>
                              <h3 className="font-display font-bold">
                                {teamA?.short_name} vs {teamB?.short_name}
                              </h3>
                              <p className="text-sm text-muted-foreground">{match.venue}</p>
                            </div>
                            <div className="flex gap-2">
                              <Button onClick={() => setActiveMatch(match.id)}>
                                <Play className="w-4 h-4 mr-2" /> Continue Scoring
                              </Button>
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive hover:bg-destructive/10">
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>Delete Live Match?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      This will permanently delete the match between {teamA?.name} and {teamB?.name}, including all ball-by-ball data. This action cannot be undone.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                    <AlertDialogAction
                                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                      onClick={() => handleDeleteMatch(match.id)}
                                    >
                                      Delete Match
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}

              {/* Scheduled Matches */}
              {scheduledMatches.length > 0 && (
                <div className="space-y-4">
                  <h2 className="font-display text-xl font-bold">Scheduled Matches</h2>
                  {scheduledMatches.map(match => {
                    const teamA = teams.find(t => t.id === match.team_a_id);
                    const teamB = teams.find(t => t.id === match.team_b_id);
                    return (
                    <MatchStartCard
                        key={match.id}
                        match={match}
                        teamA={teamA!}
                        teamB={teamB!}
                        onStart={handleStartMatch}
                        onDelete={handleDeleteMatch}
                      />
                    );
                  })}
                </div>
              )}

              {/* Super Over Matches */}
              {superOverMatches.length > 0 && (
                <div className="space-y-4">
                  <h2 className="font-display text-xl font-bold flex items-center gap-2">
                    <Zap className="w-5 h-5 text-amber-500" />
                    Super Over In Progress
                  </h2>
                  {superOverMatches.map(match => {
                    const teamA = teams.find(t => t.id === match.team_a_id);
                    const teamB = teams.find(t => t.id === match.team_b_id);
                    return (
                      <Card key={match.id} className="score-card border-amber-500/50">
                        <CardContent className="pt-4">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <Zap className="w-5 h-5 text-amber-500" />
                              <div>
                                <h3 className="font-display font-bold">
                                  {teamA?.short_name} vs {teamB?.short_name}
                                </h3>
                                <p className="text-sm text-amber-600">Super Over</p>
                              </div>
                            </div>
                            <Button onClick={() => setActiveMatch(match.id)}>
                              <Play className="w-4 h-4 mr-2" /> Continue Super Over
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}

              {/* Match History */}
              {completedMatches.length > 0 && (
                <div className="space-y-4">
                  <h2 className="font-display text-xl font-bold flex items-center gap-2">
                    <History className="w-5 h-5 text-muted-foreground" />
                    Match History
                  </h2>
                  {completedMatches.map(match => {
                    const teamA = teams.find(t => t.id === match.team_a_id);
                    const teamB = teams.find(t => t.id === match.team_b_id);
                    const winner = match.winner_team_id ? teams.find(t => t.id === match.winner_team_id) : null;
                    
                    return (
                      <Card 
                        key={match.id} 
                        className="score-card bg-muted/30 cursor-pointer hover:bg-muted/50 transition-colors"
                        onClick={() => setSelectedHistoryMatch(match)}
                      >
                        <CardContent className="pt-4">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4">
                              <div>
                                <h3 className="font-display font-bold">
                                  {teamA?.short_name} vs {teamB?.short_name}
                                </h3>
                                <div className="flex items-center gap-2 mt-1">
                                  {match.result === 'tied' && (
                                    <span className="inline-flex items-center gap-1 text-sm text-amber-600 bg-amber-100 px-2 py-0.5 rounded-full">
                                      <Equal className="w-3 h-3" />
                                      Match Tied
                                    </span>
                                  )}
                                  {match.result === 'super_over' && (
                                    <span className="inline-flex items-center gap-1 text-sm text-amber-600 bg-amber-100 px-2 py-0.5 rounded-full">
                                      <Zap className="w-3 h-3" />
                                      Decided by Super Over
                                    </span>
                                  )}
                                  {match.result === 'won' && winner && (
                                    <span className="inline-flex items-center gap-1 text-sm text-green-600 bg-green-100 px-2 py-0.5 rounded-full">
                                      <Trophy className="w-3 h-3" />
                                      {winner.short_name} Won
                                    </span>
                                  )}
                                  {!match.result && (
                                    <span className="text-sm text-muted-foreground">Completed</span>
                                  )}
                                  {match.is_super_over && (
                                    <span className="text-xs text-muted-foreground">(Super Over)</span>
                                  )}
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <Button 
                                variant="ghost" 
                                size="sm"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedHistoryMatch(match);
                                }}
                              >
                                <Eye className="w-4 h-4 mr-2" /> View Details
                              </Button>
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button 
                                    variant="ghost" 
                                    size="icon" 
                                    className="text-destructive hover:text-destructive hover:bg-destructive/10"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent onClick={(e) => e.stopPropagation()}>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>Delete Completed Match?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      This will permanently delete the match between {teamA?.name} and {teamB?.name}, including all ball-by-ball data.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                    <AlertDialogAction
                                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                      onClick={() => handleDeleteMatch(match.id)}
                                    >
                                      Delete
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}

              {/* Match Summary Modal */}
              <MatchSummaryModal
                match={selectedHistoryMatch}
                teams={teams}
                open={!!selectedHistoryMatch}
                onClose={() => setSelectedHistoryMatch(null)}
              />
            </TabsContent>

            {/* Teams Tab */}
            <TabsContent value="teams" className="space-y-6">
              <Card className="admin-panel">
                <CardHeader>
                  <CardTitle className="font-display text-xl flex items-center gap-2">
                    <Users className="w-5 h-5 text-primary" />
                    Create Team
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Team Name</label>
                      <Input
                        placeholder="Mumbai Indians"
                        value={newTeamName}
                        onChange={(e) => setNewTeamName(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Short Name (3-4 chars)</label>
                      <Input
                        placeholder="MI"
                        maxLength={4}
                        value={newTeamShort}
                        onChange={(e) => setNewTeamShort(e.target.value.toUpperCase())}
                      />
                    </div>
                  </div>
                  <Button onClick={handleCreateTeam}>
                    <Plus className="w-4 h-4 mr-2" /> Create Team
                  </Button>
                </CardContent>
              </Card>

              {/* Team List */}
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {teams.map(team => {
                  const teamPlayerCount = players.filter(p => p.team_id === team.id).length;
                  const teamMatchCount = matches.filter(m => m.team_a_id === team.id || m.team_b_id === team.id).length;
                  const canDelete = teamPlayerCount === 0 && teamMatchCount === 0;
                  
                  return (
                    <Card key={team.id} className="score-card">
                      <CardContent className="pt-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="team-logo w-12 h-12">
                              <span className="font-display font-bold">{team.short_name.substring(0, 2)}</span>
                            </div>
                            <div>
                              <h3 className="font-display font-bold">{team.name}</h3>
                              <p className="text-sm text-muted-foreground">
                                {teamPlayerCount} players
                              </p>
                            </div>
                          </div>
                          {canDelete ? (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="text-destructive hover:text-destructive hover:bg-destructive/10"
                              onClick={() => handleDeleteTeam(team.id)}
                              title="Delete team"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          ) : (
                            <div className="text-xs text-muted-foreground max-w-[100px] text-right">
                              Delete players first
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </TabsContent>

            {/* Players Tab */}
            <TabsContent value="players" className="space-y-6">
              <Card className="admin-panel">
                <CardHeader>
                  <CardTitle className="font-display text-xl">Add Player</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Player Name</label>
                      <Input
                        placeholder="Virat Kohli"
                        value={newPlayerName}
                        onChange={(e) => setNewPlayerName(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Team</label>
                      <Select value={newPlayerTeam} onValueChange={setNewPlayerTeam}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select team" />
                        </SelectTrigger>
                        <SelectContent>
                          {teams.map(t => (
                            <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Role</label>
                      <Select value={newPlayerRole} onValueChange={(v) => setNewPlayerRole(v as PlayerRole)}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="batsman">Batsman</SelectItem>
                          <SelectItem value="bowler">Bowler</SelectItem>
                          <SelectItem value="all_rounder">All-rounder</SelectItem>
                          <SelectItem value="wicket_keeper">Wicket Keeper</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Jersey #</label>
                      <Input
                        type="number"
                        placeholder="18"
                        value={newPlayerJersey}
                        onChange={(e) => setNewPlayerJersey(e.target.value)}
                      />
                    </div>
                  </div>
                  <Button onClick={handleCreatePlayer} disabled={teams.length === 0}>
                    <Plus className="w-4 h-4 mr-2" /> Add Player
                  </Button>
                </CardContent>
              </Card>

              {/* Players by Team */}
              {teams.map(team => {
                const teamPlayers = players.filter(p => p.team_id === team.id);
                if (teamPlayers.length === 0) return null;
                return (
                  <div key={team.id} className="space-y-3">
                    <h3 className="font-display font-bold text-lg">{team.name}</h3>
                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
                      {teamPlayers.map(player => (
                        <Card key={player.id} className="bg-card/50">
                          <CardContent className="py-3 px-4">
                            <div className="flex items-center justify-between">
                              <div>
                                <p className="font-medium">{player.name}</p>
                                <p className="text-xs text-muted-foreground capitalize">
                                  {player.role.replace('_', ' ')}
                                </p>
                              </div>
                              <div className="flex items-center gap-2">
                                {player.jersey_number && (
                                  <span className="font-display font-bold text-primary">
                                    #{player.jersey_number}
                                  </span>
                                )}
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7 text-destructive hover:text-destructive hover:bg-destructive/10"
                                  onClick={() => handleDeletePlayer(player.id)}
                                >
                                  <Trash2 className="w-3 h-3" />
                                </Button>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  </div>
                );
              })}
            </TabsContent>
          </Tabs>
        )}
      </main>
    </div>
  );
}

// Match Start Card with Toss
function MatchStartCard({ match, teamA, teamB, onStart, onDelete }: {
  match: Match;
  teamA: Team;
  teamB: Team;
  onStart: (matchId: string, tossWinner: string, decision: 'bat' | 'bowl') => void;
  onDelete: (matchId: string) => void;
}) {
  const [tossWinner, setTossWinner] = useState('');
  const [tossDecision, setTossDecision] = useState<'bat' | 'bowl'>('bat');

  return (
    <Card className="score-card">
      <CardContent className="pt-4 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-display font-bold text-lg">
              {teamA.short_name} vs {teamB.short_name}
            </h3>
            <p className="text-sm text-muted-foreground">
              {match.venue} • {match.total_overs} Overs
            </p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="text-destructive hover:text-destructive hover:bg-destructive/10"
            onClick={() => onDelete(match.id)}
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-border">
          <div className="space-y-2">
            <label className="text-sm font-medium">Toss Winner</label>
            <Select value={tossWinner} onValueChange={setTossWinner}>
              <SelectTrigger>
                <SelectValue placeholder="Who won the toss?" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={teamA.id}>{teamA.name}</SelectItem>
                <SelectItem value={teamB.id}>{teamB.name}</SelectItem>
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

          <div className="flex items-end">
            <Button
              className="w-full"
              onClick={() => onStart(match.id, tossWinner, tossDecision)}
              disabled={!tossWinner}
            >
              <Play className="w-4 h-4 mr-2" /> Start Match
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// Active Scoring Session
function ActiveScoringSession({ matchId, teams, allPlayers, onClose, onRefresh }: {
  matchId: string;
  teams: Team[];
  allPlayers: Player[];
  onClose: () => void;
  onRefresh: () => void;
}) {
  const {
    match,
    teamA,
    teamB,
    ballEvents,
    loading,
    refetch,
    getInningsSummary,
    getRecentBalls,
    getRunRate,
  } = useMatch(matchId);

  if (loading || !match || !teamA || !teamB) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  // Determine batting/bowling teams
  const battingTeamId = match.current_innings === 1
    ? (match.toss_decision === 'bat' ? match.toss_winner_id : (match.toss_winner_id === teamA.id ? teamB.id : teamA.id))
    : (match.toss_decision === 'bat' ? (match.toss_winner_id === teamA.id ? teamB.id : teamA.id) : match.toss_winner_id);
  
  const bowlingTeamId = battingTeamId === teamA.id ? teamB.id : teamA.id;

  const currentSummary = getInningsSummary(match.current_innings);
  const innings1Summary = getInningsSummary(1);
  const innings2Summary = match.current_innings === 2 ? getInningsSummary(2) : undefined;
  const recentBalls = getRecentBalls(match.current_innings);
  const lastBall = ballEvents.filter(b => b.innings === match.current_innings && !b.is_deleted).pop();

  const dismissedBatsmanIds = Array.from(
    new Set(
      ballEvents
        .filter(
          b =>
            b.innings === match.current_innings &&
            !b.is_deleted &&
            b.is_wicket &&
            !!b.wicket_player_id
        )
        .map(b => b.wicket_player_id as string)
    )
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-2xl font-bold flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-live animate-pulse" />
          Live Scoring: {teamA.short_name} vs {teamB.short_name}
        </h2>
        <Button variant="secondary" onClick={onClose}>
          Exit Scoring
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Live Score Display */}
        <div className="space-y-4">
          <LiveScoreCard
            match={match}
            teamA={teamA}
            teamB={teamB}
            innings1Summary={innings1Summary}
            innings2Summary={innings2Summary}
            runRate={getRunRate(match.current_innings)}
          />
          <BallByBall balls={recentBalls} />
        </div>

        {/* Scoring Panel */}
        <ScoringPanel
          match={match}
          players={allPlayers}
          battingTeamId={battingTeamId || ''}
          bowlingTeamId={bowlingTeamId || ''}
          dismissedBatsmanIds={dismissedBatsmanIds}
          currentInnings={match.current_innings}
          currentOver={Math.floor(currentSummary.legal_balls / 6)}
          ballsInOver={currentSummary.legal_balls % 6}
          lastBallId={lastBall?.id}
          lastBallEvent={lastBall}
          innings1Summary={innings1Summary}
          innings2Summary={innings2Summary}
          teamAName={teamA?.short_name}
          teamBName={teamB?.short_name}
          onBallRecorded={() => {
            refetch();
            onRefresh();
          }}
        />
      </div>
    </div>
  );
}
