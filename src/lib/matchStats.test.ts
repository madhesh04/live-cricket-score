import { describe, expect, it } from "vitest";
import { matchStats } from "./matchStats";

const innings = (total_runs: number, legal_balls: number, wickets = 0) => ({
  match_id: "m", innings: 1, total_runs, wickets, legal_balls, current_over: 0,
});
const match = { team_a_id: "a", team_b_id: "b", total_overs: 5, toss_winner_id: "b", toss_decision: "bat" as const };
const teams = [{ id: "a", short_name: "AAA" }, { id: "b", short_name: "BBB" }] as const;

describe("matchStats", () => {
  it("names the team that actually batted first", () => {
    const s = matchStats(match, teams[0], teams[1], innings(40, 24));
    expect([s.first, s.second]).toEqual(["BBB", "AAA"]);
    expect(s.summary).toBe("BBB are 40/0 after 4.0 overs.");
    expect(s.facts).toEqual(["Run rate 10.00", "At this rate: 50 from 5 overs"]);
    expect(s.estimate).toBeNull();
  });

  it("describes a chase using the chasing side's figures", () => {
    const s = matchStats(match, teams[0], teams[1], innings(40, 30), innings(0, 6));
    expect(s.summary).toBe("AAA need 41 runs from 24 balls.");
    expect(s.facts).toEqual(["Run rate 0.00", "Required rate 10.25", "Wickets lost 0"]);
  });

  it("says so once the chase is over", () => {
    expect(matchStats(match, teams[0], teams[1], innings(40, 30), innings(41, 20)).summary).toBe("AAA have passed the target of 41.");
  });

  it("gives an estimate that always totals 100", () => {
    const s = matchStats(match, teams[0], teams[1], innings(40, 30), innings(30, 20));
    expect(s.estimate).toEqual({ first: 70, second: 30 });
  });
});
