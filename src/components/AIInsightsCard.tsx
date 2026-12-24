import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Loader2, Sparkles } from 'lucide-react';
import type { AIInsight, Match, InningsSummary, Team } from '@/types/cricket';

interface AIInsightsCardProps {
  match: Match;
  teamA: Team;
  teamB: Team;
  innings1Summary: InningsSummary;
  innings2Summary?: InningsSummary;
  variant?: 'default' | 'tv';
}

export function AIInsightsCard({
  match,
  teamA,
  teamB,
  innings1Summary,
  innings2Summary,
  variant = 'default',
}: AIInsightsCardProps) {
  const [insights, setInsights] = useState<AIInsight | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastFetchedBalls, setLastFetchedBalls] = useState(0);

  const isTv = variant === 'tv';
  const totalBalls = innings1Summary.legal_balls + (innings2Summary?.legal_balls || 0);

  // Determine which team batted first based on toss
  // If toss winner chose to bat, they bat first; if bowl, opponent bats first
  const getBattingTeams = () => {
    const tossWinnerId = match.toss_winner_id;
    const tossDecision = match.toss_decision;
    
    let battingTeamInnings1: string;
    let battingTeamInnings2: string;
    
    if (tossWinnerId && tossDecision) {
      // Determine which team won the toss
      const tossWinnerIsTeamA = tossWinnerId === teamA.id;
      const tossWinner = tossWinnerIsTeamA ? teamA : teamB;
      const tossLoser = tossWinnerIsTeamA ? teamB : teamA;
      
      if (tossDecision === 'bat') {
        // Toss winner bats first
        battingTeamInnings1 = tossWinner.short_name;
        battingTeamInnings2 = tossLoser.short_name;
      } else {
        // Toss winner bowls first, so opponent bats first
        battingTeamInnings1 = tossLoser.short_name;
        battingTeamInnings2 = tossWinner.short_name;
      }
    } else {
      // Default: teamA bats first
      battingTeamInnings1 = teamA.short_name;
      battingTeamInnings2 = teamB.short_name;
    }
    
    console.log('Batting teams:', { battingTeamInnings1, battingTeamInnings2, tossWinnerId, tossDecision });
    return { battingTeamInnings1, battingTeamInnings2 };
  };

  const fetchInsights = async () => {
    setLoading(true);
    setError(null);

    try {
      // Simple mock insights for now
      const mockInsights = {
        summary: `${teamA.short_name} scored ${innings1Summary.total_runs}/${innings1Summary.wickets} in ${Math.floor(innings1Summary.legal_balls / 6)}.${innings1Summary.legal_balls % 6} overs. ${innings2Summary ? `${teamB.short_name} needs ${innings1Summary.total_runs - innings2Summary.total_runs + 1} runs from ${(match.total_overs * 6) - innings2Summary.legal_balls} balls.` : `${teamB.short_name} to chase.`}`,
        prediction: innings2Summary ? 
          (innings2Summary.total_runs > innings1Summary.total_runs ? `${teamB.short_name} likely to win` : 
           innings2Summary.total_runs === innings1Summary.total_runs ? "Match heading for a tie" :
           `${teamA.short_name} in strong position`) :
          `Target of ${innings1Summary.total_runs + 1} is ${innings1Summary.total_runs > 150 ? 'challenging' : 'achievable'}`,
        winProbability: {
          teamA: innings2Summary ? 
            Math.max(10, Math.min(90, 50 + (innings1Summary.total_runs - innings2Summary.total_runs) * 2)) : 50,
          teamB: innings2Summary ? 
            Math.max(10, Math.min(90, 50 + (innings2Summary.total_runs - innings1Summary.total_runs) * 2)) : 50
        },
        keyFactors: [
          `Run rate: ${((innings2Summary?.total_runs || innings1Summary.total_runs) / Math.max(1, (innings2Summary?.legal_balls || innings1Summary.legal_balls) / 6)).toFixed(2)}`,
          `Wickets in hand: ${10 - (innings2Summary?.wickets || innings1Summary.wickets)}`,
          innings2Summary ? `Required rate: ${((innings1Summary.total_runs - innings2Summary.total_runs + 1) / Math.max(1, ((match.total_overs * 6) - innings2Summary.legal_balls) / 6)).toFixed(2)}` : `First innings total: ${innings1Summary.total_runs}`
        ]
      };
      
      setInsights(mockInsights);
      setLastFetchedBalls(totalBalls);
    } catch (err) {
      setError('AI insights temporarily unavailable');
    } finally {
      setLoading(false);
    }
  };

  // Auto-refresh insights every 12 balls (2 overs) or on first load
  useEffect(() => {
    if (match.status === 'live' && totalBalls > 0 && totalBalls - lastFetchedBalls >= 12) {
      fetchInsights();
    }
    // Keyed on the ball count so insights refresh on progress, not on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [totalBalls, match.status]);

  return (
    <div className={isTv ? 'score-card-tv p-8' : 'score-card p-6'}>
      <div className="flex items-center justify-between mb-6">
        <h3 className={`font-display font-semibold flex items-center gap-2 ${isTv ? 'text-2xl' : 'text-lg'}`}>
          <Sparkles className={`text-primary ${isTv ? 'w-6 h-6' : 'w-5 h-5'}`} />
          AI Insights
        </h3>
        <Button
          variant="ghost"
          size="sm"
          onClick={fetchInsights}
          disabled={loading || match.status !== 'live'}
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Refresh'}
        </Button>
      </div>

      {error && (
        <p className="text-destructive text-sm">{error}</p>
      )}

      {!insights && !loading && !error && (
        <div className="text-center py-6">
          <p className="text-muted-foreground mb-4">
            Get AI-powered match analysis and predictions
          </p>
          <Button onClick={fetchInsights} disabled={match.status !== 'live'}>
            <Sparkles className="w-4 h-4 mr-2" />
            Generate Insights
          </Button>
        </div>
      )}

      {loading && (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      )}

      {insights && (
        <div className="space-y-6">
          {/* Match Summary */}
          <div className="space-y-2">
            <h4 className={`font-semibold text-primary ${isTv ? 'text-lg' : 'text-sm'}`}>
              Match Situation
            </h4>
            <p className={`text-foreground leading-relaxed ${isTv ? 'text-xl' : 'text-sm'}`}>
              {insights.summary}
            </p>
          </div>

          {/* Win Probability */}
          <div className="space-y-3">
            <h4 className={`font-semibold text-primary ${isTv ? 'text-lg' : 'text-sm'}`}>
              Win Probability
            </h4>
            <div className="space-y-3">
              {/* Team labels with percentages */}
              <div className="flex justify-between items-center">
                <span className={`font-medium ${isTv ? 'text-lg' : 'text-sm'}`}>
                  {teamA.short_name}
                </span>
                <div className="flex items-center gap-6">
                  <span className={`font-bold text-primary ${isTv ? 'text-xl' : 'text-base'}`}>
                    {Math.round(insights.winProbability?.teamA ?? 0)}%
                  </span>
                  <span className={`font-bold text-blue-500 ${isTv ? 'text-xl' : 'text-base'}`}>
                    {Math.round(insights.winProbability?.teamB ?? 0)}%
                  </span>
                </div>
                <span className={`font-medium ${isTv ? 'text-lg' : 'text-sm'}`}>
                  {teamB.short_name}
                </span>
              </div>
              {/* Combined progress bar */}
              <div className="h-4 bg-muted rounded-full overflow-hidden flex">
                <div
                  className="h-full bg-primary transition-all duration-500"
                  style={{ width: `${insights.winProbability?.teamA ?? 0}%` }}
                />
                <div
                  className="h-full bg-blue-500 transition-all duration-500"
                  style={{ width: `${insights.winProbability?.teamB ?? 0}%` }}
                />
              </div>
            </div>
          </div>

          {/* Prediction */}
          <div className="space-y-2">
            <h4 className={`font-semibold text-primary ${isTv ? 'text-lg' : 'text-sm'}`}>
              Prediction
            </h4>
            <p className={`text-foreground leading-relaxed ${isTv ? 'text-xl' : 'text-sm'}`}>
              {insights.prediction}
            </p>
          </div>

          {/* Key Factors */}
          {insights.keyFactors.length > 0 && (
            <div className="space-y-2">
              <h4 className={`font-semibold text-primary ${isTv ? 'text-lg' : 'text-sm'}`}>
                Key Factors
              </h4>
              <ul className={`list-disc list-inside space-y-2 text-muted-foreground ${isTv ? 'text-lg' : 'text-sm'} leading-relaxed`}>
                {insights.keyFactors.map((factor, i) => (
                  <li key={i}>{factor}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
