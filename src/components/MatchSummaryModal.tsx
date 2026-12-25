import { useState, useEffect } from 'react';
import { bowlerRunsConceded, compareDeliveries, isBowlerWicket } from '@/lib/scoring';
import { supabase } from '@/integrations/supabase/client';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { AreaChart, Area, XAxis, YAxis, BarChart, Bar, PieChart, Pie, Cell, ResponsiveContainer, LineChart, Line } from 'recharts';
import { Trophy, Target, Zap, TrendingUp, User, Calendar, MapPin, Clock, Equal, Download, FileSpreadsheet, FileText } from 'lucide-react';
import { exportToExcel, exportToPDF } from '@/lib/matchExport';
import { toast } from 'sonner';
import type { Match, Team, Player, BallEvent, BatsmanStats, BowlerStats } from '@/types/cricket';

// Closing the Android share sheet also rejects; that is not a failure.
const reportExportError = (error: Error) => {
  if (!/cancell?ed/i.test(error.message)) toast.error('Could not save the file');
};

interface MatchSummaryModalProps {
  match: Match | null;
  teams: Team[];
  open: boolean;
  onClose: () => void;
}

export function MatchSummaryModal({ match, teams, open, onClose }: MatchSummaryModalProps) {
  const [ballEvents, setBallEvents] = useState<BallEvent[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [loading, setLoading] = useState(true);

  const teamA = teams.find(t => t.id === match?.team_a_id);
  const teamB = teams.find(t => t.id === match?.team_b_id);
  const winner = match?.winner_team_id ? teams.find(t => t.id === match.winner_team_id) : null;

  useEffect(() => {
    if (!match || !open) return;

    const fetchData = async () => {
      setLoading(true);
      const [ballRes, playerRes] = await Promise.all([
        supabase
          .from('ball_events')
          .select('*')
          .eq('match_id', match.id)
          .eq('is_deleted', false)
          .order('innings', { ascending: true })
          .order('over_number', { ascending: true })
          .order('ball_number', { ascending: true }),
        supabase
          .from('players')
          .select('*')
          .in('team_id', [match.team_a_id, match.team_b_id])
      ]);
      
      setBallEvents(((ballRes.data || []) as BallEvent[]).sort(compareDeliveries));
      setPlayers((playerRes.data || []) as Player[]);
      setLoading(false);
    };

    fetchData();
  }, [match, open]);

  // Calculate innings data
  const getInningsData = (innings: number) => {
    const inningsBalls = ballEvents.filter(b => b.innings === innings);
    const totalRuns = inningsBalls.reduce((sum, b) => sum + b.runs + b.extras_runs, 0);
    const wickets = inningsBalls.filter(b => b.is_wicket).length;
    const legalBalls = inningsBalls.filter(b => b.is_legal_delivery).length;
    const overs = Math.floor(legalBalls / 6);
    const balls = legalBalls % 6;
    const fours = inningsBalls.filter(b => b.is_boundary_four).length;
    const sixes = inningsBalls.filter(b => b.is_boundary_six).length;
    const extras = inningsBalls.reduce((sum, b) => sum + b.extras_runs, 0);
    
    return { totalRuns, wickets, overs, balls, legalBalls, fours, sixes, extras, inningsBalls };
  };

  // Get batsman stats for an innings
  const getBatsmanStats = (innings: number): BatsmanStats[] => {
    const inningsBalls = ballEvents.filter(b => b.innings === innings);
    const batsmanMap = new Map<string, BatsmanStats>();

    inningsBalls.forEach(ball => {
      const strikerId = ball.striker_id;
      const player = players.find(p => p.id === strikerId);
      
      if (!batsmanMap.has(strikerId)) {
        batsmanMap.set(strikerId, {
          player_id: strikerId,
          player_name: player?.name || 'Unknown',
          runs: 0,
          balls_faced: 0,
          fours: 0,
          sixes: 0,
          strike_rate: 0,
          is_out: false,
        });
      }

      const stats = batsmanMap.get(strikerId)!;
      
      if (ball.is_legal_delivery || ball.extras_type === 'no_ball') {
        stats.balls_faced++;
      }
      
      stats.runs += ball.runs;
      if (ball.is_boundary_four) stats.fours++;
      if (ball.is_boundary_six) stats.sixes++;
      
      if (ball.is_wicket && ball.wicket_player_id === strikerId) {
        stats.is_out = true;
      }

      stats.strike_rate = stats.balls_faced > 0 
        ? parseFloat(((stats.runs / stats.balls_faced) * 100).toFixed(1))
        : 0;
    });

    return Array.from(batsmanMap.values()).sort((a, b) => b.runs - a.runs);
  };

  // Get bowler stats for an innings
  const getBowlerStats = (innings: number): BowlerStats[] => {
    const inningsBalls = ballEvents.filter(b => b.innings === innings);
    const bowlerMap = new Map<string, BowlerStats>();

    inningsBalls.forEach(ball => {
      const bowlerId = ball.bowler_id;
      const player = players.find(p => p.id === bowlerId);
      
      if (!bowlerMap.has(bowlerId)) {
        bowlerMap.set(bowlerId, {
          player_id: bowlerId,
          player_name: player?.name || 'Unknown',
          overs: 0,
          balls: 0,
          runs_conceded: 0,
          wickets: 0,
          economy: 0,
          maidens: 0,
        });
      }

      const stats = bowlerMap.get(bowlerId)!;
      
      if (ball.is_legal_delivery) {
        stats.balls++;
        stats.overs = Math.floor(stats.balls / 6);
      }
      
      stats.runs_conceded += bowlerRunsConceded(ball);
      if (isBowlerWicket(ball)) {
        stats.wickets++;
      }

      const oversDecimal = stats.balls / 6;
      stats.economy = oversDecimal > 0 
        ? parseFloat((stats.runs_conceded / oversDecimal).toFixed(2))
        : 0;
    });

    return Array.from(bowlerMap.values()).sort((a, b) => b.wickets - a.wickets || a.economy - b.economy);
  };

  // Over-by-over run progression
  const getRunProgression = (innings: number) => {
    const inningsBalls = ballEvents.filter(b => b.innings === innings);
    const overMap = new Map<number, number>();
    let cumulative = 0;

    inningsBalls.forEach(ball => {
      const runs = ball.runs + ball.extras_runs;
      cumulative += runs;
      overMap.set(ball.over_number, cumulative);
    });

    return Array.from(overMap.entries())
      .map(([over, runs]) => ({ over: over + 1, runs }))
      .sort((a, b) => a.over - b.over);
  };

  // Runs distribution by type
  const getRunsDistribution = (innings: number) => {
    const inningsBalls = ballEvents.filter(b => b.innings === innings);
    const singles = inningsBalls.filter(b => b.runs === 1).length;
    const doubles = inningsBalls.filter(b => b.runs === 2).length;
    const triples = inningsBalls.filter(b => b.runs === 3).length;
    const fours = inningsBalls.filter(b => b.is_boundary_four).length;
    const sixes = inningsBalls.filter(b => b.is_boundary_six).length;
    const dots = inningsBalls.filter(b => b.runs === 0 && b.extras_runs === 0 && !b.is_wicket).length;

    return [
      { name: 'Dots', value: dots, color: 'hsl(var(--muted-foreground))' },
      { name: '1s', value: singles, color: 'hsl(var(--primary))' },
      { name: '2s', value: doubles, color: 'hsl(var(--accent))' },
      { name: '3s', value: triples, color: 'hsl(210, 80%, 60%)' },
      { name: '4s', value: fours * 4, color: 'hsl(142, 76%, 36%)' },
      { name: '6s', value: sixes * 6, color: 'hsl(48, 96%, 53%)' },
    ].filter(d => d.value > 0);
  };

  // Wickets by type
  const getWicketTypes = (innings: number) => {
    const inningsBalls = ballEvents.filter(b => b.innings === innings && b.is_wicket);
    const types: Record<string, number> = {};
    
    inningsBalls.forEach(ball => {
      const type = ball.wicket_type;
      types[type] = (types[type] || 0) + 1;
    });

    return Object.entries(types).map(([type, count]) => ({
      type: type.replace('_', ' ').toUpperCase(),
      count
    }));
  };

  const innings1 = getInningsData(1);
  const innings2 = getInningsData(2);
  
  // Determine batting team for each innings based on toss
  const getBattingTeam = (innings: number) => {
    if (!match || !teamA || !teamB) return null;
    const tossBatFirst = match.toss_decision === 'bat' 
      ? match.toss_winner_id 
      : (match.toss_winner_id === match.team_a_id ? match.team_b_id : match.team_a_id);
    
    if (innings === 1) {
      return tossBatFirst === match.team_a_id ? teamA : teamB;
    }
    return tossBatFirst === match.team_a_id ? teamB : teamA;
  };

  const batting1Team = getBattingTeam(1);
  const batting2Team = getBattingTeam(2);

  if (!match) return null;

  const chartConfig = {
    runs: { label: 'Runs', color: 'hsl(var(--primary))' },
    wickets: { label: 'Wickets', color: 'hsl(var(--destructive))' }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl flex max-h-[90vh] w-[calc(100%-1rem)] flex-col p-0">
        <DialogHeader className="p-4 pt-10 sm:p-6 sm:pb-4 border-b border-border bg-gradient-to-r from-primary/10 to-accent/10">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <DialogTitle className="font-display text-2xl">
                {teamA?.name} vs {teamB?.name}
              </DialogTitle>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2 text-sm text-muted-foreground">
                {match.venue && (
                  <span className="flex items-center gap-1">
                    <MapPin className="w-4 h-4" /> {match.venue}
                  </span>
                )}
                <span className="flex items-center gap-1">
                  <Clock className="w-4 h-4" /> {match.total_overs} Overs
                </span>
                {match.match_date && (
                  <span className="flex items-center gap-1">
                    <Calendar className="w-4 h-4" />
                    {new Date(match.match_date).toLocaleDateString()}
                  </span>
                )}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {match.result === 'tied' && (
                <Badge variant="secondary" className="bg-muted text-primary rounded-md text-base px-3 py-1.5">
                  <Equal className="w-4 h-4 mr-2" /> Match Tied
                </Badge>
              )}
              {match.result === 'super_over' && winner && (
                <Badge variant="secondary" className="bg-muted text-primary rounded-md text-base px-3 py-1.5">
                  <Zap className="w-4 h-4 mr-2" /> {winner.short_name} Won (Super Over)
                </Badge>
              )}
              {match.result === 'won' && winner && (
                <Badge variant="default" className="bg-primary text-primary-foreground rounded-md text-base px-3 py-1.5">
                  <Trophy className="w-4 h-4 mr-2" /> {winner.name} Won
                </Badge>
              )}
              
              {/* Download Buttons */}
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    if (!teamA || !teamB || !batting1Team || !batting2Team) return;
                    exportToExcel({
                      match,
                      teamA,
                      teamB,
                      batting1Team,
                      batting2Team,
                      innings1,
                      innings2,
                      batsmen1: getBatsmanStats(1),
                      batsmen2: getBatsmanStats(2),
                      bowlers1: getBowlerStats(1),
                      bowlers2: getBowlerStats(2),
                      winner,
                    }).catch(reportExportError);
                  }}
                  disabled={loading}
                  className="gap-2"
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  Excel
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    if (!teamA || !teamB || !batting1Team || !batting2Team) return;
                    exportToPDF({
                      match,
                      teamA,
                      teamB,
                      batting1Team,
                      batting2Team,
                      innings1,
                      innings2,
                      batsmen1: getBatsmanStats(1),
                      batsmen2: getBatsmanStats(2),
                      bowlers1: getBowlerStats(1),
                      bowlers2: getBowlerStats(2),
                      winner,
                    }).catch(reportExportError);
                  }}
                  disabled={loading}
                  className="gap-2"
                >
                  <FileText className="w-4 h-4" />
                  PDF
                </Button>
              </div>
            </div>
          </div>
        </DialogHeader>

        <div className="min-h-0 min-w-0 flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary" />
            </div>
          ) : (
            <Tabs defaultValue="summary" className="p-6">
              <TabsList className="grid w-full grid-cols-4 mb-6">
                <TabsTrigger value="summary">Summary</TabsTrigger>
                <TabsTrigger value="innings1">1st Innings</TabsTrigger>
                <TabsTrigger value="innings2">2nd Innings</TabsTrigger>
                <TabsTrigger value="charts">Charts</TabsTrigger>
              </TabsList>

              {/* Summary Tab */}
              <TabsContent value="summary" className="space-y-6">
                {/* Score Comparison */}
                <div className="grid grid-cols-2 gap-4">
                  <Card className="relative overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent" />
                    <CardContent className="pt-6 relative">
                      <div className="text-center">
                        <p className="text-sm text-muted-foreground mb-1">1st Innings</p>
                        <h3 className="font-display text-lg font-bold">{batting1Team?.short_name}</h3>
                        <p className="text-4xl font-display font-bold text-primary mt-2">
                          {innings1.totalRuns}/{innings1.wickets}
                        </p>
                        <p className="text-muted-foreground">
                          ({innings1.overs}.{innings1.balls} overs)
                        </p>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="relative overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-br from-accent/5 to-transparent" />
                    <CardContent className="pt-6 relative">
                      <div className="text-center">
                        <p className="text-sm text-muted-foreground mb-1">2nd Innings</p>
                        <h3 className="font-display text-lg font-bold">{batting2Team?.short_name}</h3>
                        <p className="text-4xl font-display font-bold text-primary mt-2">
                          {innings2.totalRuns}/{innings2.wickets}
                        </p>
                        <p className="text-muted-foreground">
                          ({innings2.overs}.{innings2.balls} overs)
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Match Stats Grid */}
                <div className="grid grid-cols-4 gap-4">
                  <Card>
                    <CardContent className="pt-4 text-center">
                      <Zap className="w-6 h-6 mx-auto text-amber-500 mb-2" />
                      <p className="text-2xl font-bold">{innings1.fours + innings2.fours}</p>
                      <p className="text-xs text-muted-foreground">Total Fours</p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="pt-4 text-center">
                      <Target className="w-6 h-6 mx-auto text-green-500 mb-2" />
                      <p className="text-2xl font-bold">{innings1.sixes + innings2.sixes}</p>
                      <p className="text-xs text-muted-foreground">Total Sixes</p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="pt-4 text-center">
                      <TrendingUp className="w-6 h-6 mx-auto text-primary mb-2" />
                      <p className="text-2xl font-bold">
                        {((innings1.totalRuns + innings2.totalRuns) / ((innings1.legalBalls + innings2.legalBalls) / 6)).toFixed(2)}
                      </p>
                      <p className="text-xs text-muted-foreground">Avg Run Rate</p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="pt-4 text-center">
                      <User className="w-6 h-6 mx-auto text-destructive mb-2" />
                      <p className="text-2xl font-bold">{innings1.wickets + innings2.wickets}</p>
                      <p className="text-xs text-muted-foreground">Total Wickets</p>
                    </CardContent>
                  </Card>
                </div>

                {/* Run Progression Comparison */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Run Progression</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ChartContainer config={chartConfig} className="h-64 w-full">
                      <LineChart>
                        <XAxis dataKey="over" type="number" domain={[1, match.total_overs]} />
                        <YAxis />
                        <ChartTooltip content={<ChartTooltipContent />} />
                        <Line 
                          data={getRunProgression(1)} 
                          type="monotone" 
                          dataKey="runs" 
                          stroke="hsl(var(--primary))" 
                          strokeWidth={2}
                          dot={false}
                          name={batting1Team?.short_name}
                        />
                        <Line 
                          data={getRunProgression(2)} 
                          type="monotone" 
                          dataKey="runs" 
                          stroke="hsl(var(--accent))" 
                          strokeWidth={2}
                          dot={false}
                          name={batting2Team?.short_name}
                        />
                      </LineChart>
                    </ChartContainer>
                    <div className="flex justify-center gap-6 mt-4">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full bg-primary" />
                        <span className="text-sm">{batting1Team?.short_name}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full bg-accent" />
                        <span className="text-sm">{batting2Team?.short_name}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* 1st Innings Tab */}
              <TabsContent value="innings1" className="space-y-6">
                <InningsDetails 
                  innings={1}
                  battingTeam={batting1Team}
                  batsmanStats={getBatsmanStats(1)}
                  bowlerStats={getBowlerStats(2)}
                  inningsData={innings1}
                  runsDistribution={getRunsDistribution(1)}
                  wicketTypes={getWicketTypes(1)}
                />
              </TabsContent>

              {/* 2nd Innings Tab */}
              <TabsContent value="innings2" className="space-y-6">
                <InningsDetails 
                  innings={2}
                  battingTeam={batting2Team}
                  batsmanStats={getBatsmanStats(2)}
                  bowlerStats={getBowlerStats(1)}
                  inningsData={innings2}
                  runsDistribution={getRunsDistribution(2)}
                  wicketTypes={getWicketTypes(2)}
                />
              </TabsContent>

              {/* Charts Tab */}
              <TabsContent value="charts" className="space-y-6">
                <div className="grid grid-cols-2 gap-6">
                  {/* Scoring Rate Comparison */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Scoring Comparison</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ChartContainer config={chartConfig} className="h-64 w-full">
                        <BarChart data={[
                          { name: batting1Team?.short_name || 'Team A', runs: innings1.totalRuns, wickets: innings1.wickets },
                          { name: batting2Team?.short_name || 'Team B', runs: innings2.totalRuns, wickets: innings2.wickets }
                        ]}>
                          <XAxis dataKey="name" />
                          <YAxis />
                          <ChartTooltip content={<ChartTooltipContent />} />
                          <Bar dataKey="runs" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ChartContainer>
                    </CardContent>
                  </Card>

                  {/* Boundaries Comparison */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Boundaries</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ChartContainer config={chartConfig} className="h-64 w-full">
                        <BarChart data={[
                          { name: '4s', [batting1Team?.short_name || 'Team A']: innings1.fours, [batting2Team?.short_name || 'Team B']: innings2.fours },
                          { name: '6s', [batting1Team?.short_name || 'Team A']: innings1.sixes, [batting2Team?.short_name || 'Team B']: innings2.sixes }
                        ]}>
                          <XAxis dataKey="name" />
                          <YAxis />
                          <ChartTooltip content={<ChartTooltipContent />} />
                          <Bar dataKey={batting1Team?.short_name || 'Team A'} fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                          <Bar dataKey={batting2Team?.short_name || 'Team B'} fill="hsl(var(--accent))" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ChartContainer>
                    </CardContent>
                  </Card>

                  {/* 1st Innings Runs Distribution */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">{batting1Team?.short_name} - Runs Distribution</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={getRunsDistribution(1)}
                              cx="50%"
                              cy="50%"
                              innerRadius={50}
                              outerRadius={80}
                              paddingAngle={2}
                              dataKey="value"
                              label={({ name, value }) => `${name}: ${value}`}
                            >
                              {getRunsDistribution(1).map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.color} />
                              ))}
                            </Pie>
                            <ChartTooltip />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                    </CardContent>
                  </Card>

                  {/* 2nd Innings Runs Distribution */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">{batting2Team?.short_name} - Runs Distribution</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={getRunsDistribution(2)}
                              cx="50%"
                              cy="50%"
                              innerRadius={50}
                              outerRadius={80}
                              paddingAngle={2}
                              dataKey="value"
                              label={({ name, value }) => `${name}: ${value}`}
                            >
                              {getRunsDistribution(2).map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.color} />
                              ))}
                            </Pie>
                            <ChartTooltip />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>
            </Tabs>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

// Innings Details Sub-component
interface InningsDetailsProps {
  innings: number;
  battingTeam: Team | null | undefined;
  batsmanStats: BatsmanStats[];
  bowlerStats: BowlerStats[];
  inningsData: {
    totalRuns: number;
    wickets: number;
    overs: number;
    balls: number;
    fours: number;
    sixes: number;
    extras: number;
  };
  runsDistribution: { name: string; value: number; color: string }[];
  wicketTypes: { type: string; count: number }[];
}

function InningsDetails({ 
  innings, 
  battingTeam, 
  batsmanStats, 
  bowlerStats, 
  inningsData, 
  runsDistribution,
  wicketTypes
}: InningsDetailsProps) {
  return (
    <div className="space-y-6">
      {/* Innings Header */}
      <Card className="bg-gradient-to-r from-primary/10 to-transparent">
        <CardContent className="py-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display text-xl font-bold">{battingTeam?.name}</h3>
              <p className="text-muted-foreground">Innings {innings}</p>
            </div>
            <div className="text-right">
              <p className="text-4xl font-display font-bold">
                {inningsData.totalRuns}/{inningsData.wickets}
              </p>
              <p className="text-muted-foreground">
                ({inningsData.overs}.{inningsData.balls} overs)
              </p>
            </div>
          </div>
          <Separator className="my-4" />
          <div className="grid grid-cols-4 gap-4 text-center">
            <div>
              <p className="text-2xl font-bold">{inningsData.fours}</p>
              <p className="text-xs text-muted-foreground">Fours</p>
            </div>
            <div>
              <p className="text-2xl font-bold">{inningsData.sixes}</p>
              <p className="text-xs text-muted-foreground">Sixes</p>
            </div>
            <div>
              <p className="text-2xl font-bold">{inningsData.extras}</p>
              <p className="text-xs text-muted-foreground">Extras</p>
            </div>
            <div>
              <p className="text-2xl font-bold">
                {(inningsData.totalRuns / (inningsData.overs + inningsData.balls / 6)).toFixed(2)}
              </p>
              <p className="text-xs text-muted-foreground">Run Rate</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Batting Scorecard */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Batting</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-2 font-medium">Batsman</th>
                  <th className="text-center py-2 font-medium">R</th>
                  <th className="text-center py-2 font-medium">B</th>
                  <th className="text-center py-2 font-medium">4s</th>
                  <th className="text-center py-2 font-medium">6s</th>
                  <th className="text-center py-2 font-medium">SR</th>
                </tr>
              </thead>
              <tbody>
                {batsmanStats.map((batsman, idx) => (
                  <tr key={batsman.player_id} className={idx % 2 === 0 ? 'bg-muted/30' : ''}>
                    <td className="py-2">
                      <div className="flex items-center gap-2">
                        <span className={batsman.is_out ? 'text-muted-foreground' : 'font-medium'}>
                          {batsman.player_name}
                        </span>
                        {!batsman.is_out && batsman.balls_faced > 0 && (
                          <Badge variant="outline" className="text-xs">not out</Badge>
                        )}
                      </div>
                    </td>
                    <td className="text-center font-bold">{batsman.runs}</td>
                    <td className="text-center text-muted-foreground">{batsman.balls_faced}</td>
                    <td className="text-center">{batsman.fours}</td>
                    <td className="text-center">{batsman.sixes}</td>
                    <td className="text-center">{batsman.strike_rate}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Bowling Scorecard */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Bowling</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-2 font-medium">Bowler</th>
                  <th className="text-center py-2 font-medium">O</th>
                  <th className="text-center py-2 font-medium">R</th>
                  <th className="text-center py-2 font-medium">W</th>
                  <th className="text-center py-2 font-medium">Econ</th>
                </tr>
              </thead>
              <tbody>
                {bowlerStats.map((bowler, idx) => (
                  <tr key={bowler.player_id} className={idx % 2 === 0 ? 'bg-muted/30' : ''}>
                    <td className="py-2 font-medium">{bowler.player_name}</td>
                    <td className="text-center">{bowler.overs}.{bowler.balls % 6}</td>
                    <td className="text-center">{bowler.runs_conceded}</td>
                    <td className="text-center font-bold text-primary">{bowler.wickets}</td>
                    <td className="text-center">{bowler.economy}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Wickets Breakdown */}
      {wicketTypes.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Fall of Wickets</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {wicketTypes.map((w) => (
                <Badge key={w.type} variant="secondary">
                  {w.type}: {w.count}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
