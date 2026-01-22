import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { MapPin, Clock } from 'lucide-react';
import type { Match, Team, BatsmanStats, BowlerStats } from '@/types/cricket';

interface MatchSummaryPanelProps {
  match: Match;
  teamA: Team;
  teamB: Team;
  batsmen: BatsmanStats[];
  bowlers: BowlerStats[];
  currentStriker?: string | null;
  currentNonStriker?: string | null;
  variant?: 'default' | 'tv';
}

export function MatchSummaryPanel({
  match,
  teamA,
  teamB,
  batsmen,
  bowlers,
  currentStriker,
  currentNonStriker,
  variant = 'default',
}: MatchSummaryPanelProps) {
  const isTv = variant === 'tv';
  
  // Get batting team name based on current innings and toss
  const getBattingTeamName = () => {
    const tossWinner = match.toss_winner_id;
    const elected = match.toss_decision;
    const currentInnings = match.current_innings || 1;

    let firstBattingTeam: Team;
    if (tossWinner === teamA.id) {
      firstBattingTeam = elected === 'bat' ? teamA : teamB;
    } else {
      firstBattingTeam = elected === 'bat' ? teamB : teamA;
    }

    if (currentInnings === 1) {
      return firstBattingTeam.name;
    } else {
      return firstBattingTeam.id === teamA.id ? teamB.name : teamA.name;
    }
  };

  // Get bowling team name
  const getBowlingTeamName = () => {
    const battingTeamName = getBattingTeamName();
    return battingTeamName === teamA.name ? teamB.name : teamA.name;
  };

  // Sort batsmen: active (not out) first, then by runs
  const sortedBatsmen = [...batsmen].sort((a, b) => {
    if (!a.is_out && b.is_out) return -1;
    if (a.is_out && !b.is_out) return 1;
    return b.runs - a.runs;
  });

  // Sort bowlers by wickets, then by economy
  const sortedBowlers = [...bowlers].sort((a, b) => {
    if (b.wickets !== a.wickets) return b.wickets - a.wickets;
    return a.economy - b.economy;
  });

  return (
    <Card className={isTv ? 'score-card-tv h-full' : 'score-card'}>
      <CardHeader className={isTv ? 'pb-4' : 'pb-2'}>
        <CardTitle className={isTv ? 'text-2xl lg:text-3xl' : 'text-lg'}>
          <span className="gradient-text-primary font-display">
            {teamA.name} vs {teamB.name}
          </span>
        </CardTitle>
        <div className={`flex items-center gap-4 text-muted-foreground ${isTv ? 'text-lg' : 'text-sm'}`}>
          <span className="flex items-center gap-1">
            <MapPin className={isTv ? 'w-5 h-5' : 'w-4 h-4'} />
            {match.venue || 'Venue TBD'}
          </span>
          <span className="flex items-center gap-1">
            <Clock className={isTv ? 'w-5 h-5' : 'w-4 h-4'} />
            {match.total_overs} Overs
          </span>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-6">
        {/* Batting Section */}
        <div>
          <h3 className={`font-display font-bold mb-3 ${isTv ? 'text-xl lg:text-2xl' : 'text-base'}`}>
            Batting
            <span className="text-muted-foreground font-normal ml-2 text-sm">
              ({getBattingTeamName()})
            </span>
          </h3>
          
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className={`text-muted-foreground border-b border-border ${isTv ? 'text-base' : 'text-xs'}`}>
                  <th className="text-left py-2 font-medium">Batsman</th>
                  <th className={`text-center py-2 font-medium ${isTv ? 'w-16' : 'w-12'}`}>R</th>
                  <th className={`text-center py-2 font-medium ${isTv ? 'w-16' : 'w-12'}`}>B</th>
                  <th className={`text-center py-2 font-medium ${isTv ? 'w-16' : 'w-12'}`}>4s</th>
                  <th className={`text-center py-2 font-medium ${isTv ? 'w-16' : 'w-12'}`}>6s</th>
                  <th className={`text-center py-2 font-medium ${isTv ? 'w-20' : 'w-14'}`}>SR</th>
                </tr>
              </thead>
              <tbody>
                {sortedBatsmen.length > 0 ? (
                  sortedBatsmen.map((batsman) => {
                    const isAtCrease = batsman.player_id === currentStriker || batsman.player_id === currentNonStriker;
                    const isStriker = batsman.player_id === currentStriker;
                    
                    return (
                      <tr 
                        key={batsman.player_id} 
                        className={`border-b border-border/50 ${isAtCrease ? 'bg-primary/5' : ''} ${isTv ? 'text-lg' : 'text-sm'}`}
                      >
                        <td className="py-3">
                          <div className="flex items-center gap-2">
                            <span className={`${isStriker ? 'text-primary font-semibold' : ''} ${batsman.is_out ? 'text-muted-foreground' : ''}`}>
                              {batsman.player_name}
                              {isStriker && <span className="text-primary ml-1">*</span>}
                            </span>
                            {!batsman.is_out && batsman.balls_faced > 0 && (
                              <Badge variant="outline" className={`${isTv ? 'text-sm px-2' : 'text-xs px-1.5'} bg-emerald-500/10 text-emerald-500 border-emerald-500/30`}>
                                not out
                              </Badge>
                            )}
                          </div>
                        </td>
                        <td className={`text-center py-3 font-bold ${isTv ? 'text-xl' : ''}`}>
                          {batsman.runs}
                        </td>
                        <td className="text-center py-3 text-muted-foreground">
                          {batsman.balls_faced}
                        </td>
                        <td className="text-center py-3 text-muted-foreground">
                          {batsman.fours}
                        </td>
                        <td className="text-center py-3 text-muted-foreground">
                          {batsman.sixes}
                        </td>
                        <td className="text-center py-3 text-muted-foreground">
                          {batsman.strike_rate.toFixed(1)}
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={6} className="py-4 text-center text-muted-foreground">
                      No batting data yet
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Bowling Section */}
        <div>
          <h3 className={`font-display font-bold mb-3 ${isTv ? 'text-xl lg:text-2xl' : 'text-base'}`}>
            Bowling
            <span className="text-muted-foreground font-normal ml-2 text-sm">
              ({getBowlingTeamName()})
            </span>
          </h3>
          
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className={`text-muted-foreground border-b border-border ${isTv ? 'text-base' : 'text-xs'}`}>
                  <th className="text-left py-2 font-medium">Bowler</th>
                  <th className={`text-center py-2 font-medium ${isTv ? 'w-16' : 'w-12'}`}>O</th>
                  <th className={`text-center py-2 font-medium ${isTv ? 'w-16' : 'w-12'}`}>R</th>
                  <th className={`text-center py-2 font-medium ${isTv ? 'w-16' : 'w-12'}`}>W</th>
                  <th className={`text-center py-2 font-medium ${isTv ? 'w-20' : 'w-14'}`}>Econ</th>
                </tr>
              </thead>
              <tbody>
                {sortedBowlers.length > 0 ? (
                  sortedBowlers.map((bowler) => (
                    <tr 
                      key={bowler.player_id} 
                      className={`border-b border-border/50 ${isTv ? 'text-lg' : 'text-sm'}`}
                    >
                      <td className="py-3">
                        {bowler.player_name}
                      </td>
                      <td className="text-center py-3 text-muted-foreground">
                        {bowler.overs}
                      </td>
                      <td className="text-center py-3 text-muted-foreground">
                        {bowler.runs_conceded}
                      </td>
                      <td className={`text-center py-3 font-bold ${bowler.wickets > 0 ? 'text-primary' : ''} ${isTv ? 'text-xl' : ''}`}>
                        {bowler.wickets}
                      </td>
                      <td className="text-center py-3 text-muted-foreground">
                        {bowler.economy.toFixed(2)}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="py-4 text-center text-muted-foreground">
                      No bowling data yet
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
