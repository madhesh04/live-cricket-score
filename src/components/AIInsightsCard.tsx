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

    const { battingTeamInnings1, battingTeamInnings2 } = getBattingTeams();

    try {
      const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/cricket-ai-insights`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({
          match: {
            id: match.id,
            total_overs: match.total_overs,
            current_innings: match.current_innings,
            status: match.status,
          },
          teamA: { name: teamA.name, short_name: teamA.short_name },
          teamB: { name: teamB.name, short_name: teamB.short_name },
          innings1Summary,
          innings2Summary,
          battingTeamInnings1,
          battingTeamInnings2,
        }),
      });

      if (!response.ok) {
        if (response.status === 429) {
          throw new Error('Rate limit exceeded. Please try again later.');
        }
        throw new Error('Failed to fetch insights');
      }

      const data = await response.json();
      setInsights(data);
      setLastFetchedBalls(totalBalls);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load insights');
    } finally {
      setLoading(false);
    }
  };

  // Auto-refresh insights every 12 balls (2 overs) or on first load
  useEffect(() => {
    if (match.status === 'live' && totalBalls > 0 && totalBalls - lastFetchedBalls >= 12) {
      fetchInsights();
    }
  }, [totalBalls, match.status]);

  return (
    <div className={isTv ? 'score-card-tv' : 'score-card'}>
      <div className="flex items-center justify-between mb-4">
        <h3 className={`font-display font-semibold flex items-center gap-2 ${isTv ? 'text-2xl' : 'text-lg'}`}>
          <Sparkles className={`text-accent ${isTv ? 'w-6 h-6' : 'w-5 h-5'}`} />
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
        <div className="space-y-4">
          {/* Match Summary */}
          <div>
            <h4 className={`font-semibold text-primary mb-1 ${isTv ? 'text-lg' : 'text-sm'}`}>
              Match Situation
            </h4>
            <p className={`text-foreground ${isTv ? 'text-xl' : 'text-sm'}`}>
              {insights.summary}
            </p>
          </div>

          {/* Win Probability */}
          <div>
            <h4 className={`font-semibold text-primary mb-2 ${isTv ? 'text-lg' : 'text-sm'}`}>
              Win Probability
            </h4>
            <div className="space-y-2">
              {/* Team labels with percentages */}
              <div className="flex justify-between items-center">
                <span className={`font-medium ${isTv ? 'text-lg' : 'text-sm'}`}>
                  {teamA.short_name}
                </span>
                <div className="flex items-center gap-4">
                  <span className={`font-bold text-primary ${isTv ? 'text-xl' : 'text-base'}`}>
                    {insights.winProbability?.teamA ?? 0}%
                  </span>
                  <span className={`font-bold text-accent ${isTv ? 'text-xl' : 'text-base'}`}>
                    {insights.winProbability?.teamB ?? 0}%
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
                  className="h-full bg-accent transition-all duration-500"
                  style={{ width: `${insights.winProbability?.teamB ?? 0}%` }}
                />
              </div>
            </div>
          </div>

          {/* Prediction */}
          <div>
            <h4 className={`font-semibold text-primary mb-1 ${isTv ? 'text-lg' : 'text-sm'}`}>
              Prediction
            </h4>
            <p className={`text-foreground ${isTv ? 'text-xl' : 'text-sm'}`}>
              {insights.prediction}
            </p>
          </div>

          {/* Key Factors */}
          {insights.keyFactors.length > 0 && (
            <div>
              <h4 className={`font-semibold text-primary mb-1 ${isTv ? 'text-lg' : 'text-sm'}`}>
                Key Factors
              </h4>
              <ul className={`list-disc list-inside space-y-1 text-muted-foreground ${isTv ? 'text-lg' : 'text-sm'}`}>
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
