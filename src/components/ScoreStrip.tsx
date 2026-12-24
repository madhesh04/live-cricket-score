import type { BallEvent, InningsSummary, Match } from "@/types/cricket";
import { BallChip } from "@/components/BallByBall";

interface ScoreStripProps {
  match: Match;
  battingTeam: string;
  summary: InningsSummary;
  firstInnings?: InningsSummary;
  runRate: number;
  balls: BallEvent[];
}

/** The scorer's view of the board: score, chase and the current over, in three lines. */
export function ScoreStrip({ match, battingTeam, summary, firstInnings, runRate, balls }: ScoreStripProps) {
  const overs = `${Math.floor(summary.legal_balls / 6)}.${summary.legal_balls % 6}`;
  const lastOver = balls.length ? balls[balls.length - 1].over_number : 0;
  const need = firstInnings ? firstInnings.total_runs + 1 - summary.total_runs : null;
  const left = match.total_overs * 6 - summary.legal_balls;

  return (
    <section className="scoreboard rounded-lg p-3" aria-label="Score">
      <div className="flex items-baseline justify-between gap-3">
        <span className="truncate font-display text-2xl font-semibold">{battingTeam}</span>
        <span className="font-display text-5xl font-bold leading-none tabular-nums">
          {summary.total_runs}/{summary.wickets}
        </span>
      </div>
      <div className="flex justify-between gap-3 text-sm text-muted-foreground">
        <span>
          {overs} of {match.total_overs} overs
        </span>
        <span>
          {need !== null && need > 0 ? `Need ${need} from ${left}` : `Run rate ${runRate.toFixed(2)}`}
        </span>
      </div>
      <div className="mt-2 flex min-h-7 gap-1.5 overflow-x-auto">
        {balls
          .filter((b) => b.over_number === lastOver)
          .map((ball) => (
            <BallChip key={ball.id} ball={ball} className="h-7 min-w-7 text-sm" />
          ))}
      </div>
    </section>
  );
}
