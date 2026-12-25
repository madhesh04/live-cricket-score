import { test as base, expect, type Page } from "@playwright/test";

type Row = Record<string, unknown> & { id: string };

const names: Record<string, string> = {
  A1: "Arun Kumar", A2: "Bala Murugan", A3: "Charan Raj", A4: "Deepak S", A5: "Elango V",
  B1: "Dinesh K", B2: "Eshwar P", B3: "Farhan Ali", B4: "Ganesh R", B5: "Hari N",
};
const player = (id: string, team_id: string) => ({ id, name: names[id], team_id, role: "all_rounder" });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** An in-memory stand-in for the Supabase REST API, with switches to make calls fail or lag. */
export class Fake {
  rpcCalls: string[] = [];
  fault = { patchMatches: false, getBalls: false, slowMatchPatch: 0, slowPlayers: 0, playerHasHistory: false, signOut: false };
  private n = 0;
  teams = [
    { id: "t1", name: "Chennai Strikers", short_name: "CHS" },
    { id: "t2", name: "Madurai Kings", short_name: "MDK" },
  ];
  db: Record<string, Row[]> = {
    teams: this.teams,
    players: [],
    matches: [],
    ball_events: [],
    tournaments: [],
    tournament_teams: [],
    user_roles: [{ id: "r", user_id: "u", role: "admin" }],
  };

  constructor() {
    this.squads(5);
    this.db.matches.push({
      id: "m1", team_a_id: "t1", team_b_id: "t2", team_a: this.teams[0], team_b: this.teams[1],
      total_overs: 2, status: "live", toss_winner_id: "t1", toss_decision: "bat",
      current_innings: 1, venue: "College Ground", created_at: new Date().toISOString(),
    });
  }

  get match() {
    // Tests poke arbitrary match columns.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return this.db.matches[0] as Row & Record<string, any>;
  }
  get balls() {
    return this.db.ball_events.filter((b) => !b.is_deleted);
  }
  squads(sizeA: number) {
    this.db.players = [
      ...["A1", "A2", "A3", "A4", "A5"].slice(0, sizeA).map((i) => player(i, "t1")),
      ...["B1", "B2", "B3", "B4", "B5"].map((i) => player(i, "t2")),
    ];
  }
  addBall(fields: Record<string, unknown>) {
    this.db.ball_events.push({
      id: "x" + ++this.n, match_id: "m1", innings: 1, over_number: 0, ball_number: this.n,
      striker_id: "A1", non_striker_id: "A2", bowler_id: "B1", runs: 0, extras_type: "none",
      extras_runs: 0, is_wicket: false, wicket_type: "none", is_legal_delivery: true,
      is_boundary_four: false, is_boundary_six: false, is_deleted: false,
      created_at: new Date(Date.now() + this.n).toISOString(), ...fields,
    });
  }

  async attach(page: Page) {
    await page.route((u) => !u.href.startsWith("http://127.0.0.1"), (r) => r.abort());
    await page.route("http://fake.test/**", async (route) => {
      const req = route.request();
      const url = new URL(req.url());
      const table = url.pathname.split("/").pop()!;
      const headers = {
        "access-control-allow-origin": "*",
        "access-control-allow-headers": "*",
        "access-control-allow-methods": "*",
      };
      const fail = () =>
        route.fulfill({ status: 500, headers, contentType: "application/json", body: '{"message":"boom"}' });
      if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers });

      if (url.pathname.includes("/rpc/")) this.rpcCalls.push(table);
      if (table === "delete_own_account") return route.fulfill({ status: 204, headers });
      if (url.pathname.startsWith("/auth/"))
        return route.fulfill({ status: this.fault.signOut ? 500 : 204, headers });

      if (table === "undo_delivery") {
        if (this.fault.patchMatches) return fail();
        const ball = this.db.ball_events.find((r) => r.id === req.postDataJSON()._ball_id)!;
        const m = this.match;
        if (!ball.is_deleted) {
          if (m.status === "completed" && ["won", "tied"].includes(m.result))
            Object.assign(m, { status: "live", result: null, winner_team_id: null });
          if (m.current_innings > (ball.innings as number)) m.current_innings = ball.innings;
          ball.is_deleted = true;
        }
        return route.fulfill({ status: 204, headers });
      }

      const matches = (row: Row) =>
        [...url.searchParams].every(([k, v]) =>
          v.startsWith("eq.") ? String(row[k]) === v.slice(3)
            : v.startsWith("in.") ? v.slice(4, -1).split(",").includes(String(row[k]))
            : true,
        );

      if (req.method() === "POST") {
        this.addBall(req.postDataJSON());
        return route.fulfill({ status: 201, headers, body: "" });
      }
      if (req.method() === "PATCH") {
        if (table === "matches") {
          if (this.fault.patchMatches) return fail();
          if (this.fault.slowMatchPatch) await sleep(this.fault.slowMatchPatch);
        }
        this.db[table].filter(matches).forEach((r) => Object.assign(r, req.postDataJSON()));
        return route.fulfill({ status: 204, headers });
      }
      if (req.method() === "DELETE") {
        if (table === "players" && this.fault.playerHasHistory)
          return route.fulfill({
            status: 409, headers, contentType: "application/json",
            body: '{"code":"23503","message":"violates foreign key constraint"}',
          });
        this.db[table] = this.db[table].filter((r) => !matches(r));
        if (table === "teams") this.teams = this.db[table] as typeof this.teams;
        return route.fulfill({ status: 204, headers });
      }
      if (table === "ball_events" && this.fault.getBalls) return fail();
      if (table === "players" && this.fault.slowPlayers) {
        const ms = this.fault.slowPlayers;
        this.fault.slowPlayers = 0;
        await sleep(ms);
      }
      const rows = (this.db[table] ?? []).filter(matches);
      const single = (req.headers()["accept"] ?? "").includes("object");
      return route.fulfill({
        headers, contentType: "application/json",
        body: JSON.stringify(single ? rows[0] : rows),
      });
    });
    await page.addInitScript(() => {
      if (!sessionStorage.getItem("signed-in-once")) {
        sessionStorage.setItem("signed-in-once", "1");
        localStorage.setItem("sb-fake-auth-token", JSON.stringify({
          access_token: "x.y.z", refresh_token: "r", expires_at: 4102444800,
          token_type: "bearer", user: { id: "u", email: "a@b.c" },
        }));
      }
      const w = window as unknown as { __audio: string };
      w.__audio = "silent";
      HTMLMediaElement.prototype.play = function () { w.__audio = "playing"; return Promise.resolve(); };
      HTMLMediaElement.prototype.pause = function () { w.__audio = "silent"; };
    });
  }
}

export const test = base.extend<{ fake: Fake }>({
  fake: async ({ page }, provide) => {
    const fake = new Fake();
    await fake.attach(page);
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await provide(fake);
    expect(errors, "page errors").toEqual([]);
  },
});

export { expect, names };
