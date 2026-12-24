import { BarChart3 } from "lucide-react";
import { matchStats } from "@/lib/matchStats";
import type { InningsSummary, Match, Team } from "@/types/cricket";

interface MatchStatsCardProps {
  match: Match;
  teamA: Team;
  teamB: Team;
  innings1Summary: InningsSummary;
  innings2Summary?: InningsSummary;
}

export function MatchStatsCard({ match, teamA, teamB, innings1Summary, innings2Summary }: MatchStatsCardProps) {
  const stats = matchStats(match, teamA, teamB, innings1Summary, innings2Summary);
  const started = innings1Summary.legal_balls > 0 || !!innings2Summary;

  return (
    <section className="score-card space-y-3" aria-label="Match stats">
      <h3 className="flex items-center gap-2 font-display text-lg font-semibold">
        <BarChart3 className="h-5 w-5 text-primary" />
        Match stats
      </h3>
      {!started ? (
        <p className="text-sm text-muted-foreground">Stats appear after the first ball.</p>
      ) : (
        <>
          <p>{stats.summary}</p>
          <ul className="space-y-1 text-sm text-muted-foreground">
            {stats.facts.map((fact) => (
              <li key={fact}>{fact}</li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
