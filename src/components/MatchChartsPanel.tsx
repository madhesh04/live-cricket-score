import { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import type { BallEvent, Team } from '@/types/cricket';

interface MatchChartsPanelProps {
  ballEvents: BallEvent[];
  currentInnings: number;
  teamA: Team;
  teamB: Team;
  variant?: 'default' | 'tv';
}

const CHART_COLORS = {
  primary: 'hsl(var(--primary))',
  secondary: 'hsl(var(--secondary))',
  accent: 'hsl(var(--accent))',
  muted: 'hsl(var(--muted))',
  destructive: 'hsl(var(--destructive))',
  emerald: '#10b981',
  amber: '#f59e0b',
  blue: '#3b82f6',
  purple: '#8b5cf6',
  pink: '#ec4899',
};

export function MatchChartsPanel({
  ballEvents,
  currentInnings,
  teamA,
  teamB,
  variant = 'default',
}: MatchChartsPanelProps) {
  const isTv = variant === 'tv';

  // Filter balls for current innings
  const inningsBalls = useMemo(() => 
    ballEvents.filter(b => b.innings === currentInnings && !b.is_deleted),
    [ballEvents, currentInnings]
  );

  // Run progression data (cumulative runs per over)
  const runProgressionData = useMemo(() => {
    const overData: { over: number; runs: number; cumulative: number }[] = [];
    let cumulative = 0;

    const overMap = new Map<number, number>();
    inningsBalls.forEach(ball => {
      const overNum = ball.over_number;
      const totalRuns = ball.runs + ball.extras_runs;
      overMap.set(overNum, (overMap.get(overNum) || 0) + totalRuns);
    });

    const sortedOvers = Array.from(overMap.entries()).sort((a, b) => a[0] - b[0]);
    sortedOvers.forEach(([over, runs]) => {
      cumulative += runs;
      overData.push({ over: over + 1, runs, cumulative });
    });

    return overData;
  }, [inningsBalls]);

  // Over-by-over run rate
  const overByOverData = useMemo(() => {
    const overMap = new Map<number, { runs: number; balls: number }>();
    
    inningsBalls.forEach(ball => {
      const overNum = ball.over_number;
      const existing = overMap.get(overNum) || { runs: 0, balls: 0 };
      existing.runs += ball.runs + ball.extras_runs;
      if (ball.is_legal_delivery) existing.balls++;
      overMap.set(overNum, existing);
    });

    return Array.from(overMap.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([over, data]) => ({
        over: `${over + 1}`,
        runs: data.runs,
      }));
  }, [inningsBalls]);

  // Scoring breakdown (dots, singles, 2s, 3s, boundaries)
  const scoringBreakdownData = useMemo(() => {
    let dots = 0, singles = 0, twos = 0, threes = 0, fours = 0, sixes = 0;

    inningsBalls.forEach(ball => {
      if (ball.is_boundary_six) {
        sixes++;
      } else if (ball.is_boundary_four) {
        fours++;
      } else if (ball.runs === 0 && ball.extras_runs === 0) {
        dots++;
      } else if (ball.runs === 1) {
        singles++;
      } else if (ball.runs === 2) {
        twos++;
      } else if (ball.runs === 3) {
        threes++;
      }
    });

    return [
      { name: 'Dots', value: dots, color: CHART_COLORS.muted },
      { name: '1s', value: singles, color: CHART_COLORS.blue },
      { name: '2s', value: twos, color: CHART_COLORS.purple },
      { name: '3s', value: threes, color: CHART_COLORS.pink },
      { name: '4s', value: fours, color: CHART_COLORS.emerald },
      { name: '6s', value: sixes, color: CHART_COLORS.amber },
    ].filter(d => d.value > 0);
  }, [inningsBalls]);

  // Boundary distribution
  const boundaryData = useMemo(() => {
    let fours = 0, sixes = 0;
    
    inningsBalls.forEach(ball => {
      if (ball.is_boundary_four) fours++;
      if (ball.is_boundary_six) sixes++;
    });

    return [
      { type: 'Fours', count: fours, runs: fours * 4 },
      { type: 'Sixes', count: sixes, runs: sixes * 6 },
    ];
  }, [inningsBalls]);

  // Extras breakdown
  const extrasData = useMemo(() => {
    let wides = 0, noBalls = 0, byes = 0, legByes = 0;
    
    inningsBalls.forEach(ball => {
      if (ball.extras_type === 'wide') wides += ball.extras_runs;
      if (ball.extras_type === 'no_ball') noBalls += ball.extras_runs;
      if (ball.extras_type === 'bye') byes += ball.extras_runs;
      if (ball.extras_type === 'leg_bye') legByes += ball.extras_runs;
    });

    return [
      { type: 'Wides', runs: wides },
      { type: 'No Balls', runs: noBalls },
      { type: 'Byes', runs: byes },
      { type: 'Leg Byes', runs: legByes },
    ].filter(d => d.runs > 0);
  }, [inningsBalls]);

  if (inningsBalls.length === 0) {
    return (
      <Card className={isTv ? 'score-card-tv h-full' : 'score-card'}>
        <CardHeader>
          <CardTitle className={isTv ? 'text-2xl' : 'text-lg'}>Match Analytics</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-center h-48">
          <p className="text-muted-foreground">No data available yet</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={isTv ? 'score-card-tv h-full' : 'score-card'}>
      <CardHeader className={isTv ? 'pb-4' : 'pb-2'}>
        <CardTitle className={isTv ? 'text-2xl lg:text-3xl' : 'text-lg'}>
          <span className="gradient-text-primary font-display">Match Analytics</span>
        </CardTitle>
      </CardHeader>
      
      <CardContent>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Run Progression Chart */}
          <div className="space-y-2">
            <h4 className={`font-semibold ${isTv ? 'text-lg' : 'text-sm'}`}>Run Progression</h4>
            <div className={isTv ? 'h-48' : 'h-36'}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={runProgressionData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis 
                    dataKey="over" 
                    stroke="hsl(var(--muted-foreground))"
                    tick={{ fontSize: isTv ? 14 : 10 }}
                  />
                  <YAxis 
                    stroke="hsl(var(--muted-foreground))"
                    tick={{ fontSize: isTv ? 14 : 10 }}
                  />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'hsl(var(--card))', 
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px',
                    }}
                    labelStyle={{ color: 'hsl(var(--foreground))' }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="cumulative" 
                    stroke={CHART_COLORS.primary}
                    strokeWidth={2}
                    dot={{ fill: CHART_COLORS.primary, strokeWidth: 0 }}
                    name="Total Runs"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Over by Over Runs */}
          <div className="space-y-2">
            <h4 className={`font-semibold ${isTv ? 'text-lg' : 'text-sm'}`}>Runs Per Over</h4>
            <div className={isTv ? 'h-48' : 'h-36'}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={overByOverData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis 
                    dataKey="over" 
                    stroke="hsl(var(--muted-foreground))"
                    tick={{ fontSize: isTv ? 14 : 10 }}
                  />
                  <YAxis 
                    stroke="hsl(var(--muted-foreground))"
                    tick={{ fontSize: isTv ? 14 : 10 }}
                  />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'hsl(var(--card))', 
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px',
                    }}
                  />
                  <Bar 
                    dataKey="runs" 
                    fill={CHART_COLORS.emerald}
                    radius={[4, 4, 0, 0]}
                    name="Runs"
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Scoring Breakdown Pie Chart */}
          <div className="space-y-2">
            <h4 className={`font-semibold ${isTv ? 'text-lg' : 'text-sm'}`}>Scoring Breakdown</h4>
            <div className={isTv ? 'h-48' : 'h-36'}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={scoringBreakdownData}
                    cx="50%"
                    cy="50%"
                    innerRadius={isTv ? 35 : 25}
                    outerRadius={isTv ? 70 : 50}
                    paddingAngle={2}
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
                    formatter={(value: number, name: string) => [`${value} balls`, name]}
                  />
                  <Legend 
                    wrapperStyle={{ fontSize: isTv ? 14 : 10 }}
                    formatter={(value) => <span style={{ color: 'hsl(var(--foreground))' }}>{value}</span>}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Boundaries & Extras */}
          <div className="space-y-2">
            <h4 className={`font-semibold ${isTv ? 'text-lg' : 'text-sm'}`}>Boundaries & Extras</h4>
            <div className={isTv ? 'h-48' : 'h-36'}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart 
                  data={[...boundaryData, ...extrasData.map(e => ({ type: e.type, count: 0, runs: e.runs }))]}
                  layout="vertical"
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis 
                    type="number"
                    stroke="hsl(var(--muted-foreground))"
                    tick={{ fontSize: isTv ? 14 : 10 }}
                  />
                  <YAxis 
                    type="category"
                    dataKey="type"
                    stroke="hsl(var(--muted-foreground))"
                    tick={{ fontSize: isTv ? 12 : 10 }}
                    width={isTv ? 80 : 60}
                  />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'hsl(var(--card))', 
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px',
                    }}
                    formatter={(value: number) => [`${value} runs`, 'Runs']}
                  />
                  <Bar 
                    dataKey="runs" 
                    fill={CHART_COLORS.amber}
                    radius={[0, 4, 4, 0]}
                    name="Runs"
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
