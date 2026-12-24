import type { BallEvent, Match, WicketType } from "@/types/cricket";

// extras_runs holds every extra run on a delivery, including the one-run
// penalty for a wide or no-ball.

/** Runs the batters actually ran (or hit), which is what moves the strike. */
export function completedRuns(ball: BallEvent): number {
  switch (ball.extras_type) {
    case "wide":
      return Math.max(ball.extras_runs - 1, 0);
    case "no_ball":
      return ball.runs + Math.max(ball.extras_runs - 1, 0);
    case "penalty":
      return ball.runs;
    default:
      return ball.runs + ball.extras_runs;
  }
}

/** [striker, non-striker] for the delivery after this one. */
export function nextBatsmen(ball: BallEvent): [string, string] {
  const endOfOver = ball.is_legal_delivery && ball.ball_number === 6;
  const oddRuns = completedRuns(ball) % 2 === 1;
  return oddRuns !== endOfOver
    ? [ball.non_striker_id, ball.striker_id]
    : [ball.striker_id, ball.non_striker_id];
}

export function bowlerRunsConceded(ball: BallEvent): number {
  const chargedExtras = ball.extras_type === "wide" || ball.extras_type === "no_ball";
  return ball.runs + (chargedExtras ? ball.extras_runs : 0);
}

const BOWLER_WICKETS: WicketType[] = ["bowled", "caught", "lbw", "stumped", "hit_wicket"];

export function isBowlerWicket(ball: BallEvent): boolean {
  return ball.is_wicket && BOWLER_WICKETS.includes(ball.wicket_type);
}

export function maxWickets(squadSize: number, isSuperOver: boolean): number {
  if (isSuperOver) return 2;
  return squadSize > 1 ? Math.min(squadSize - 1, 10) : 10;
}

/** The limit that applied when the match was played, if it was recorded. */
export function matchWicketLimit(
  match: Pick<Match, "team_a_id" | "team_b_id" | "team_a_wicket_limit" | "team_b_wicket_limit">,
  teamId: string,
  squadSize: number,
): number {
  const recorded =
    teamId === match.team_a_id ? match.team_a_wicket_limit : match.team_b_wicket_limit;
  return recorded ?? maxWickets(squadSize, false);
}

export type InningsOutcome =
  | "continue"
  | "innings_break"
  | "chasing_won"
  | "defending_won"
  | "tied";

export function inningsOutcome(s: {
  innings: number;
  runs: number;
  wickets: number;
  legalBalls: number;
  firstInningsRuns: number;
  totalOvers: number;
  maxWickets: number;
}): InningsOutcome {
  if (s.innings === 2 && s.runs > s.firstInningsRuns) return "chasing_won";
  const over = s.wickets >= s.maxWickets || s.legalBalls >= s.totalOvers * 6;
  if (!over) return "continue";
  if (s.innings === 1) return "innings_break";
  return s.runs === s.firstInningsRuns ? "tied" : "defending_won";
}

/** Bowling order. Wides and no-balls share a ball number with the next delivery. */
export function compareDeliveries(a: BallEvent, b: BallEvent): number {
  return (
    a.innings - b.innings ||
    a.over_number - b.over_number ||
    a.ball_number - b.ball_number ||
    Date.parse(a.created_at) - Date.parse(b.created_at)
  );
}

export function battingFirstTeamId(
  match: Pick<Match, "team_a_id" | "team_b_id" | "toss_winner_id" | "toss_decision">,
): string {
  const winner = match.toss_winner_id as string;
  if (match.toss_decision === "bat") return winner;
  return winner === match.team_a_id ? match.team_b_id : match.team_a_id;
}
