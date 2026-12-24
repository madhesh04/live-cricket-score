import { describe, expect, it } from "vitest";
import {
  battingFirstTeamId, bowlerRunsConceded, compareDeliveries, completedRuns,
  inningsOutcome, isBowlerWicket, matchWicketLimit, maxWickets, nextBatsmen,
} from "./scoring";
import type { BallEvent } from "@/types/cricket";

const ball = (o: Partial<BallEvent> = {}): BallEvent => ({
  id: "b", match_id: "m", innings: 1, over_number: 0, ball_number: 1,
  striker_id: "A", non_striker_id: "B", bowler_id: "X", runs: 0,
  extras_type: "none", extras_runs: 0, is_wicket: false, wicket_type: "none",
  is_legal_delivery: true, is_boundary_four: false, is_boundary_six: false,
  timestamp: "", is_deleted: false, created_at: "2026-01-01T00:00:00Z", ...o,
});
const wide = (extras_runs: number) => ball({ extras_type: "wide", extras_runs, is_legal_delivery: false });
const noBall = (runs: number, extras_runs = 1) => ball({ extras_type: "no_ball", runs, extras_runs, is_legal_delivery: false });

describe("completedRuns", () => {
  it("excludes the penalty run on wides and no-balls", () => {
    expect(completedRuns(wide(1))).toBe(0);
    expect(completedRuns(wide(2))).toBe(1);
    expect(completedRuns(noBall(0))).toBe(0);
    expect(completedRuns(noBall(1))).toBe(1);
  });
  it("counts byes, leg byes and bat runs", () => {
    expect(completedRuns(ball({ extras_type: "bye", extras_runs: 1 }))).toBe(1);
    expect(completedRuns(ball({ extras_type: "leg_bye", extras_runs: 3 }))).toBe(3);
    expect(completedRuns(ball({ runs: 2 }))).toBe(2);
  });
});

describe("nextBatsmen", () => {
  it("keeps strike after a no-ball with nothing run", () => {
    expect(nextBatsmen(noBall(0))).toEqual(["A", "B"]);
  });
  it("swaps when a single is run on a wide or no-ball", () => {
    expect(nextBatsmen(wide(2))).toEqual(["B", "A"]);
    expect(nextBatsmen(noBall(1))).toEqual(["B", "A"]);
  });
  it("swaps at the end of an over, and twice cancels out", () => {
    expect(nextBatsmen(ball({ ball_number: 6 }))).toEqual(["B", "A"]);
    expect(nextBatsmen(ball({ ball_number: 6, runs: 1 }))).toEqual(["A", "B"]);
  });
  it("does not treat a wide on ball 6 as the end of the over", () => {
    expect(nextBatsmen({ ...wide(1), ball_number: 6 })).toEqual(["A", "B"]);
  });
});

describe("bowler figures", () => {
  it("does not charge byes, leg byes or penalty runs", () => {
    expect(bowlerRunsConceded(ball({ extras_type: "bye", extras_runs: 4 }))).toBe(0);
    expect(bowlerRunsConceded(ball({ extras_type: "leg_bye", extras_runs: 1 }))).toBe(0);
    expect(bowlerRunsConceded(ball({ runs: 1, extras_type: "penalty", extras_runs: 5 }))).toBe(1);
  });
  it("charges wides, no-balls and bat runs", () => {
    expect(bowlerRunsConceded(wide(2))).toBe(2);
    expect(bowlerRunsConceded(noBall(4))).toBe(5);
  });
  it("credits only bowler dismissals", () => {
    for (const t of ["bowled", "caught", "lbw", "stumped", "hit_wicket"] as const)
      expect(isBowlerWicket(ball({ is_wicket: true, wicket_type: t }))).toBe(true);
    for (const t of ["run_out", "retired", "timed_out", "obstructing"] as const)
      expect(isBowlerWicket(ball({ is_wicket: true, wicket_type: t }))).toBe(false);
  });
});

describe("maxWickets", () => {
  it("is one less than the squad, capped at 10", () => {
    expect(maxWickets(11, false)).toBe(10);
    expect(maxWickets(15, false)).toBe(10);
    expect(maxWickets(6, false)).toBe(5);
  });
  it("is 2 in a super over", () => expect(maxWickets(11, true)).toBe(2));
  it("falls back to 10 when the squad is unknown", () => expect(maxWickets(0, false)).toBe(10));
});

describe("inningsOutcome", () => {
  const base = { innings: 1, runs: 50, wickets: 2, legalBalls: 30, firstInningsRuns: 0, totalOvers: 20, maxWickets: 10 };
  const chase = { ...base, innings: 2, firstInningsRuns: 100 };
  it("continues mid-innings", () => expect(inningsOutcome(base)).toBe("continue"));
  it("ends innings 1 on overs or all out", () => {
    expect(inningsOutcome({ ...base, legalBalls: 120 })).toBe("innings_break");
    expect(inningsOutcome({ ...base, wickets: 10 })).toBe("innings_break");
  });
  it("ends the chase as soon as the target is reached", () => {
    expect(inningsOutcome({ ...chase, runs: 101 })).toBe("chasing_won");
  });
  it("does not end a chase just because scores are level", () => {
    expect(inningsOutcome({ ...chase, runs: 100 })).toBe("continue");
  });
  it("decides a finished chase short of the target", () => {
    expect(inningsOutcome({ ...chase, runs: 90, legalBalls: 120 })).toBe("defending_won");
    expect(inningsOutcome({ ...chase, runs: 100, wickets: 10 })).toBe("tied");
  });
});

describe("compareDeliveries", () => {
  it("orders a wide before the legal ball that shares its number", () => {
    const first = { ...wide(1), id: "w", created_at: "2026-01-01T00:00:01Z" };
    const second = ball({ id: "l", created_at: "2026-01-01T00:00:02Z" });
    expect([second, first].sort(compareDeliveries).map((b) => b.id)).toEqual(["w", "l"]);
  });
});

describe("battingFirstTeamId", () => {
  const m = { team_a_id: "a", team_b_id: "b" };
  it("follows the toss", () => {
    expect(battingFirstTeamId({ ...m, toss_winner_id: "a", toss_decision: "bat" })).toBe("a");
    expect(battingFirstTeamId({ ...m, toss_winner_id: "a", toss_decision: "bowl" })).toBe("b");
    expect(battingFirstTeamId({ ...m, toss_winner_id: "b", toss_decision: "bowl" })).toBe("a");
  });
});

describe("matchWicketLimit", () => {
  const m = { team_a_id: "a", team_b_id: "b", team_a_wicket_limit: 5, team_b_wicket_limit: 8 };
  it("uses the limit recorded on the match, not today's squad", () => {
    expect(matchWicketLimit(m, "a", 11)).toBe(5);
    expect(matchWicketLimit(m, "b", 11)).toBe(8);
  });
  it("falls back to the squad when nothing was recorded", () => {
    expect(matchWicketLimit({ team_a_id: "a", team_b_id: "b" }, "a", 7)).toBe(6);
  });
});
