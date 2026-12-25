import { AppearanceButton } from "@/components/AppearanceButton";
import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Play, Tv, LogIn, Plus, Trophy, Shield, User } from "lucide-react";
import type { Match, Team } from "@/types/cricket";

export default function Index() {
  const {
    isAuthenticated,
    isAdmin,
    role,
    signOut,
    loading: authLoading,
  } = useAuth();
  const navigate = useNavigate();
  const [matches, setMatches] = useState<
    (Match & { team_a: Team; team_b: Team })[]
  >([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMatches();
    // Load once on first render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchMatches = async () => {
    const { data } = await supabase
      .from("matches")
      .select(
        "*, team_a:teams!matches_team_a_id_fkey(*), team_b:teams!matches_team_b_id_fkey(*)",
      )
      .order("created_at", { ascending: false })
      .limit(10);

    setMatches((data || []) as unknown as typeof matches);
    setLoading(false);
  };

  const liveMatches = matches.filter((m) => m.status === "live");
  const recentMatches = matches.filter((m) => m.status !== "live");

  return (
    <div className="app-surface min-h-screen bg-background">
      {/* Hero */}
      <header className="border-b border-border">
        <div className="container flex flex-wrap items-center justify-between gap-2 py-3">
          <div className="flex items-center gap-2">
            <Trophy className="w-8 h-8 text-primary" />
            <h1 className="font-display text-3xl font-bold">NeoScorer</h1>
          </div>
          <div className="flex items-center gap-2">
            <AppearanceButton />
            {isAuthenticated ? (
              <>
                {/* Role Badge */}
                <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded bg-muted text-sm">
                  {isAdmin ? (
                    <>
                      <Shield className="w-4 h-4 text-primary" />
                      <span className="text-primary font-medium">Admin</span>
                    </>
                  ) : (
                    <>
                      <User className="w-4 h-4 text-muted-foreground" />
                      <span className="text-muted-foreground">Viewer</span>
                    </>
                  )}
                </div>

                {/* Admin Button - Only for admins */}
                {isAdmin && (
                  <Button
                    variant="secondary"
                    onClick={() => navigate("/admin")}
                  >
                    <Plus className="w-4 h-4 mr-2" /> Manage
                  </Button>
                )}

                <Button variant="ghost" onClick={() => signOut()}>
                  Sign Out
                </Button>
              </>
            ) : (
              <Button onClick={() => navigate("/auth")}>
                <LogIn className="w-4 h-4 mr-2" /> Sign in
              </Button>
            )}
          </div>
        </div>
      </header>

      <main className="container py-4 md:py-8">
        {/* Live Matches */}
        {liveMatches.length > 0 && (
          <section className="mb-10">
            <h2 className="font-display text-2xl font-bold mb-4 flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-live animate-pulse" />
              Live Matches
            </h2>
            <div className="grid md:grid-cols-2 gap-4">
              {liveMatches.map((match) => (
                <Card
                  key={match.id}
                  className="score-card hover:border-primary/50 transition-colors"
                >
                  <CardHeader className="pb-2">
                    <CardTitle className="font-display text-xl">
                      {match.team_a?.name} v {match.team_b?.name}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-muted-foreground mb-4">
                      {[match.venue, `${match.total_overs} overs`].filter(Boolean).join(", ")}
                    </p>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={() => navigate(`/live/${match.id}`)}
                      >
                        <Play className="w-4 h-4 mr-1" /> Watch Live
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => navigate(`/tv/${match.id}`)}
                      >
                        <Tv className="w-4 h-4 mr-1" /> TV Mode
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>
        )}

        {/* Recent/Scheduled */}
        {(loading || matches.length === 0 || recentMatches.length > 0) && (
        <section>
          <h2 className="font-display text-2xl font-bold mb-4">Matches</h2>
          {loading ? (
            <p className="text-muted-foreground">Loading...</p>
          ) : matches.length === 0 ? (
            <Card className="score-card text-center py-12">
              <p className="text-muted-foreground mb-4">No matches yet</p>
              {isAdmin && (
                <Button onClick={() => navigate("/admin")}>
                  Create First Match
                </Button>
              )}
            </Card>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {recentMatches.map((match) => (
                <Card key={match.id} className="score-card">
                  <CardHeader className="pb-2">
                    <CardTitle className="font-display text-lg">
                      {match.team_a?.name} v {match.team_b?.name}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground mb-3">
                      {match.status === "completed" ? "Finished" : "Not started"}, {match.total_overs} overs
                    </p>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => navigate(`/live/${match.id}`)}
                      >
                        <Play className="w-4 h-4 mr-1" /> View
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => navigate(`/tv/${match.id}`)}
                      >
                        <Tv className="w-4 h-4 mr-1" /> TV
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </section>
        )}
      </main>

      <footer className="container flex gap-4 pb-6 text-sm text-muted-foreground">
        <Link to="/privacy" className="underline">Privacy policy</Link>
        <Link to="/account" className="underline">Your account</Link>
      </footer>
    </div>
  );
}
