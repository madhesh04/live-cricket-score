import type { InningsSummary, Match, Team } from "@/types/cricket";
import { battingFirstTeamId } from "@/lib/scoring";

type StatsMatch = Pick<Match, "team_a_id" | "team_b_id" | "total_overs" | "toss_winner_id" | "toss_decision">;
type StatsTeam = Pick<Team, "id" | "short_name">;

const overs = (balls: number) => `${Math.floor(balls / 6)}.${balls % 6}`;
const rate = (runs: number, balls: number) => (balls ? (runs / balls) * 6 : 0);

/** Figures worked out from the score. Nothing here is a prediction model. */
export function matchStats(
  match: StatsMatch,
  teamA: StatsTeam,
  teamB: StatsTeam,
  firstInnings: InningsSummary,
  chase?: InningsSummary,
) {
  const aBatsFirst = !match.toss_winner_id || battingFirstTeamId(match) === teamA.id;
  const first = (aBatsFirst ? teamA : teamB).short_name;
  const second = (aBatsFirst ? teamB : teamA).short_name;
  const totalBalls = match.total_overs * 6;

  if (!chase) {
    const runRate = rate(firstInnings.total_runs, firstInnings.legal_balls);
    return {
      first,
      second,
      summary: `${first} are ${firstInnings.total_runs}/${firstInnings.wickets} after ${overs(firstInnings.legal_balls)} overs.`,
      facts: [
        `Run rate ${runRate.toFixed(2)}`,
        `At this rate: ${Math.round(runRate * match.total_overs)} from ${match.total_overs} overs`,
      ],
      estimate: null,
    };
  }

  const target = firstInnings.total_runs + 1;
  const need = target - chase.total_runs;
  const left = totalBalls - chase.legal_balls;
  const lead = Math.max(10, Math.min(90, 50 + (firstInnings.total_runs - chase.total_runs) * 2));
  return {
    first,
    second,
    summary: need <= 0 ? `${second} have passed the target of ${target}.` : `${second} need ${need} runs from ${left} balls.`,
    facts: [
      `Run rate ${rate(chase.total_runs, chase.legal_balls).toFixed(2)}`,
      `Required rate ${rate(Math.max(need, 0), left).toFixed(2)}`,
      `Wickets lost ${chase.wickets}`,
    ],
    estimate: { first: lead, second: 100 - lead },
  };
}
