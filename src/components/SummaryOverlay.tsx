import { motion, AnimatePresence } from 'framer-motion';
import { X, Users, Target, BarChart3, PieChart, TrendingUp } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart as RechartsPie,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import type { Match, Team, BatsmanStats, BowlerStats, BallEvent } from '@/types/cricket';

interface SummaryOverlayProps {
  isOpen: boolean;
  onClose?: () => void;
  match: Match;
  teamA: Team;
  teamB: Team;
  batsmen: BatsmanStats[];
  bowlers: BowlerStats[];
  ballEvents: BallEvent[];
  currentInnings: number;
  variant?: 'default' | 'tv';
}

export function SummaryOverlay({
  isOpen,
  onClose,
  match,
  teamA,
  teamB,
  batsmen,
  bowlers,
  ballEvents,
  currentInnings,
  variant = 'default',
}: SummaryOverlayProps) {
  const isTv = variant === 'tv';
  
  // Get batting team name
  const getBattingTeamName = () => {
    if (currentInnings === 1) {
      return match.toss_decision === 'bat'
        ? (match.toss_winner_id === teamA.id ? teamA.short_name : teamB.short_name)
        : (match.toss_winner_id === teamA.id ? teamB.short_name : teamA.short_name);
    }
    return match.toss_decision === 'bat'
      ? (match.toss_winner_id === teamA.id ? teamB.short_name : teamA.short_name)
      : (match.toss_winner_id === teamA.id ? teamA.short_name : teamB.short_name);
  };

  const getBowlingTeamName = () => {
    return getBattingTeamName() === teamA.short_name ? teamB.short_name : teamA.short_name;
  };

  // Calculate run progression data
  const runProgressionData = (() => {
    const inningsBalls = ballEvents.filter(b => b.innings === currentInnings && !b.is_deleted);
    const overData: { over: number; runs: number; cumulative: number }[] = [];
    let cumulative = 0;
    
    for (let i = 0; i <= Math.max(...inningsBalls.map(b => b.over_number), 0); i++) {
      const overBalls = inningsBalls.filter(b => b.over_number === i);
      const overRuns = overBalls.reduce((sum, b) => sum + b.runs + b.extras_runs, 0);
      cumulative += overRuns;
      overData.push({ over: i + 1, runs: overRuns, cumulative });
    }
    return overData;
  })();

  // Scoring breakdown pie data
  const scoringBreakdownData = (() => {
    const inningsBalls = ballEvents.filter(b => b.innings === currentInnings && !b.is_deleted);
    const dots = inningsBalls.filter(b => b.runs === 0 && b.extras_runs === 0 && b.is_legal_delivery).length;
    const singles = inningsBalls.filter(b => b.runs === 1).length;
    const twos = inningsBalls.filter(b => b.runs === 2).length;
    const threes = inningsBalls.filter(b => b.runs === 3).length;
    const fours = inningsBalls.filter(b => b.is_boundary_four).length;
    const sixes = inningsBalls.filter(b => b.is_boundary_six).length;
    
    return [
      { name: 'Dots', value: dots, color: 'hsl(var(--muted-foreground))' },
      { name: 'Singles', value: singles, color: 'hsl(var(--primary))' },
      { name: 'Twos', value: twos, color: 'hsl(var(--accent))' },
      { name: 'Threes', value: threes, color: 'hsl(210, 80%, 60%)' },
      { name: 'Fours', value: fours, color: 'hsl(var(--boundary-four))' },
      { name: 'Sixes', value: sixes, color: 'hsl(var(--boundary-six))' },
    ].filter(d => d.value > 0);
  })();

  // Extras breakdown
  const extrasData = (() => {
    const inningsBalls = ballEvents.filter(b => b.innings === currentInnings && !b.is_deleted);
    const wides = inningsBalls.filter(b => b.extras_type === 'wide').reduce((s, b) => s + b.extras_runs, 0);
    const noBalls = inningsBalls.filter(b => b.extras_type === 'no_ball').reduce((s, b) => s + b.extras_runs, 0);
    const byes = inningsBalls.filter(b => b.extras_type === 'bye').reduce((s, b) => s + b.extras_runs, 0);
    const legByes = inningsBalls.filter(b => b.extras_type === 'leg_bye').reduce((s, b) => s + b.extras_runs, 0);
    
    return [
      { name: 'Wides', value: wides },
      { name: 'No Balls', value: noBalls },
      { name: 'Byes', value: byes },
      { name: 'Leg Byes', value: legByes },
    ].filter(d => d.value > 0);
  })();

  const totalExtras = extrasData.reduce((s, d) => s + d.value, 0);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-4 z-50 bg-background/95 backdrop-blur-md overflow-auto rounded-lg border border-border"
        >
          {/* Header */}
          <div className="sticky top-0 z-10 bg-background/80 backdrop-blur border-b border-border">
            <div className="flex items-center justify-between p-4">
              <h1 className={`font-display font-bold gradient-text-primary ${isTv ? 'text-4xl' : 'text-2xl'}`}>
                Match Summary
              </h1>
              {onClose && (
                <Button variant="ghost" size="icon" onClick={onClose}>
                  <X className="w-6 h-6" />
                </Button>
              )}
            </div>
          </div>

          {/* Tabs Content */}
          <div className="p-6">
            <Tabs defaultValue="batting" className="space-y-6">
              <TabsList className={`grid grid-cols-4 w-full max-w-2xl mx-auto ${isTv ? 'h-14 text-lg' : ''}`}>
                <TabsTrigger value="batting" className="flex items-center gap-2">
                  <Users className="w-4 h-4" />
                  Batting
                </TabsTrigger>
                <TabsTrigger value="bowling" className="flex items-center gap-2">
                  <Target className="w-4 h-4" />
                  Bowling
                </TabsTrigger>
                <TabsTrigger value="charts" className="flex items-center gap-2">
                  <TrendingUp className="w-4 h-4" />
                  Run Rate
                </TabsTrigger>
                <TabsTrigger value="breakdown" className="flex items-center gap-2">
                  <PieChart className="w-4 h-4" />
                  Breakdown
                </TabsTrigger>
              </TabsList>

              {/* Batting Summary */}
              <TabsContent value="batting">
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-4"
                >
                  <Card className="glass-card">
                    <CardHeader>
                      <CardTitle className={`font-display ${isTv ? 'text-3xl' : 'text-xl'}`}>
                        {getBattingTeamName()} - Batting
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="overflow-x-auto">
                        <table className={`w-full ${isTv ? 'text-xl' : 'text-sm'}`}>
                          <thead>
                            <tr className="border-b border-border text-muted-foreground">
                              <th className="text-left py-3 px-2">Batsman</th>
                              <th className="text-center py-3 px-2">R</th>
                              <th className="text-center py-3 px-2">B</th>
                              <th className="text-center py-3 px-2">4s</th>
                              <th className="text-center py-3 px-2">6s</th>
                              <th className="text-center py-3 px-2">SR</th>
                            </tr>
                          </thead>
                          <tbody>
                            {batsmen.length === 0 ? (
                              <tr>
                                <td colSpan={6} className="text-center py-8 text-muted-foreground">
                                  No batting data yet
                                </td>
                              </tr>
                            ) : (
                              batsmen.map((b) => (
                                <tr key={b.player_id} className="border-b border-border/50">
                                  <td className="py-3 px-2 font-medium">
                                    {b.player_name}
                                    {!b.is_out && (
                                      <span className="ml-2 text-xs text-primary">*</span>
                                    )}
                                  </td>
                                  <td className="text-center py-3 px-2 font-display font-bold">
                                    {b.runs}
                                  </td>
                                  <td className="text-center py-3 px-2 text-muted-foreground">
                                    {b.balls_faced}
                                  </td>
                                  <td className="text-center py-3 px-2 text-boundary-four">
                                    {b.fours}
                                  </td>
                                  <td className="text-center py-3 px-2 text-boundary-six">
                                    {b.sixes}
                                  </td>
                                  <td className="text-center py-3 px-2">
                                    {b.strike_rate.toFixed(1)}
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                      {totalExtras > 0 && (
                        <div className="mt-4 pt-4 border-t border-border text-muted-foreground">
                          Extras: {totalExtras} ({extrasData.map(e => `${e.name.charAt(0).toLowerCase()}${e.value}`).join(', ')})
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </motion.div>
              </TabsContent>

              {/* Bowling Summary */}
              <TabsContent value="bowling">
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-4"
                >
                  <Card className="glass-card">
                    <CardHeader>
                      <CardTitle className={`font-display ${isTv ? 'text-3xl' : 'text-xl'}`}>
                        {getBowlingTeamName()} - Bowling
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="overflow-x-auto">
                        <table className={`w-full ${isTv ? 'text-xl' : 'text-sm'}`}>
                          <thead>
                            <tr className="border-b border-border text-muted-foreground">
                              <th className="text-left py-3 px-2">Bowler</th>
                              <th className="text-center py-3 px-2">O</th>
                              <th className="text-center py-3 px-2">M</th>
                              <th className="text-center py-3 px-2">R</th>
                              <th className="text-center py-3 px-2">W</th>
                              <th className="text-center py-3 px-2">Econ</th>
                            </tr>
                          </thead>
                          <tbody>
                            {bowlers.length === 0 ? (
                              <tr>
                                <td colSpan={6} className="text-center py-8 text-muted-foreground">
                                  No bowling data yet
                                </td>
                              </tr>
                            ) : (
                              bowlers.map((b) => (
                                <tr key={b.player_id} className="border-b border-border/50">
                                  <td className="py-3 px-2 font-medium">{b.player_name}</td>
                                  <td className="text-center py-3 px-2">
                                    {b.overs}.{b.balls % 6}
                                  </td>
                                  <td className="text-center py-3 px-2 text-muted-foreground">
                                    {b.maidens}
                                  </td>
                                  <td className="text-center py-3 px-2">{b.runs_conceded}</td>
                                  <td className="text-center py-3 px-2 font-display font-bold text-destructive">
                                    {b.wickets}
                                  </td>
                                  <td className="text-center py-3 px-2">
                                    {b.economy.toFixed(2)}
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              </TabsContent>

              {/* Run Rate Charts */}
              <TabsContent value="charts">
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="grid grid-cols-1 lg:grid-cols-2 gap-6"
                >
                  {/* Run Progression Line Chart */}
                  <Card className="glass-card">
                    <CardHeader>
                      <CardTitle className="font-display flex items-center gap-2">
                        <TrendingUp className="w-5 h-5 text-primary" />
                        Run Progression
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className={isTv ? 'h-80' : 'h-64'}>
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={runProgressionData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                            <XAxis dataKey="over" stroke="hsl(var(--muted-foreground))" />
                            <YAxis stroke="hsl(var(--muted-foreground))" />
                            <Tooltip
                              cursor={false}
                              contentStyle={{
                                backgroundColor: 'hsl(var(--card))',
                                border: '1px solid hsl(var(--border))',
                                borderRadius: '8px',
                              }}
                            />
                            <Line
                              type="monotone"
                              dataKey="cumulative"
                              stroke="hsl(var(--primary))"
                              strokeWidth={3}
                              dot={{ fill: 'hsl(var(--primary))' }}
                              name="Total Runs"
                            />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Runs Per Over Bar Chart */}
                  <Card className="glass-card">
                    <CardHeader>
                      <CardTitle className="font-display flex items-center gap-2">
                        <BarChart3 className="w-5 h-5 text-primary" />
                        Runs Per Over
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className={isTv ? 'h-80' : 'h-64'}>
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={runProgressionData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                            <XAxis dataKey="over" stroke="hsl(var(--muted-foreground))" />
                            <YAxis stroke="hsl(var(--muted-foreground))" />
                            <Tooltip
                              cursor={false}
                              contentStyle={{
                                backgroundColor: 'hsl(var(--card))',
                                border: '1px solid hsl(var(--border))',
                                borderRadius: '8px',
                              }}
                            />
                            <Bar
                              dataKey="runs"
                              fill="hsl(var(--primary))"
                              radius={[4, 4, 0, 0]}
                              name="Runs"
                            />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              </TabsContent>

              {/* Scoring Breakdown */}
              <TabsContent value="breakdown">
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="grid grid-cols-1 lg:grid-cols-2 gap-6"
                >
                  {/* Scoring Type Pie Chart */}
                  <Card className="glass-card">
                    <CardHeader>
                      <CardTitle className="font-display flex items-center gap-2">
                        <PieChart className="w-5 h-5 text-primary" />
                        Scoring Breakdown
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className={isTv ? 'h-80' : 'h-64'}>
                        <ResponsiveContainer width="100%" height="100%">
                          <RechartsPie>
                            <Pie
                              data={scoringBreakdownData}
                              cx="50%"
                              cy="50%"
                              labelLine={false}
                              label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                              outerRadius={isTv ? 120 : 80}
                              dataKey="value"
                            >
                              {scoringBreakdownData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.color} />
                              ))}
                            </Pie>
                            <Tooltip
                              contentStyle={{
                                backgroundColor: 'hsl(var(--card))',
                                border: '1px solid hsl(var(--border))',
                                borderRadius: '8px',
                              }}
                            />
                            <Legend />
                          </RechartsPie>
                        </ResponsiveContainer>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Extras Breakdown */}
                  <Card className="glass-card">
                    <CardHeader>
                      <CardTitle className="font-display">Extras Breakdown</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        {extrasData.length === 0 ? (
                          <p className="text-center text-muted-foreground py-8">No extras bowled</p>
                        ) : (
                          extrasData.map((extra) => (
                            <div key={extra.name} className="flex items-center justify-between">
                              <span className="text-muted-foreground">{extra.name}</span>
                              <div className="flex items-center gap-4">
                                <div className="w-32 h-3 bg-muted rounded-full overflow-hidden">
                                  <div
                                    className="h-full bg-amber-500 rounded-full"
                                    style={{ width: `${(extra.value / totalExtras) * 100}%` }}
                                  />
                                </div>
                                <span className="font-display font-bold w-8 text-right">
                                  {extra.value}
                                </span>
                              </div>
                            </div>
                          ))
                        )}
                        <div className="pt-4 border-t border-border flex justify-between">
                          <span className="font-medium">Total Extras</span>
                          <span className="font-display font-bold text-amber-500">
                            {totalExtras}
                          </span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              </TabsContent>
            </Tabs>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
