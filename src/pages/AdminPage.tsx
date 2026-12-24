import { AppearanceButton } from "@/components/AppearanceButton";
import {
  createKnockoutMatches,
  isGroupStageComplete,
} from "@/lib/knockoutGenerator";
import { generateFixtures } from "@/lib/fixtureGenerator";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { matchWicketLimit } from "@/lib/scoring";
import { useMatch } from "@/hooks/useMatch";
import { useTournament } from "@/hooks/useTournament";
import { useCrowdAudioSync } from "@/hooks/useCrowdAudioSync";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import { ScoringPanel } from "@/components/ScoringPanel";
import { ScoreStrip } from "@/components/ScoreStrip";
import { MatchSummaryModal } from "@/components/MatchSummaryModal";
import { TournamentCard } from "@/components/TournamentCard";
import { PointsTable } from "@/components/PointsTable";
import { TournamentFixtures } from "@/components/TournamentFixtures";
import { toast } from "sonner";
import {
  ArrowLeft,
  Plus,
  Users,
  Trophy,
  Play,
  Loader2,
  Trash2,
  Zap,
  History,
  Equal,
  Eye,
  Award,
  Calendar,
  Shield,
} from "lucide-react";
import { UserManagement } from "@/components/UserManagement";
import type { Team, Player, Match, PlayerRole } from "@/types/cricket";
import type {
  Tournament,
  TournamentFormat,
  TeamStanding,
  TournamentTeam,
} from "@/types/tournament";

export default function AdminPage() {
  const navigate = useNavigate();
  const { isAuthenticated, isAdmin, role, loading: authLoading } = useAuth();

  const [teams, setTeams] = useState<Team[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [tournamentTeams, setTournamentTeams] = useState<TournamentTeam[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeMatch, setActiveMatch] = useState<string | null>(null);
  const [activeTournament, setActiveTournament] = useState<string | null>(null);
  const [tournamentStandings, setTournamentStandings] = useState<
    TeamStanding[]
  >([]);

  // Tournament form state
  const [tournamentName, setTournamentName] = useState("");
  const [tournamentFormat, setTournamentFormat] =
    useState<TournamentFormat>("league");
  const [tournamentOvers, setTournamentOvers] = useState("20");
  const [tournamentVenue, setTournamentVenue] = useState("");
  const [tournamentDescription, setTournamentDescription] = useState("");
  const [selectedTournamentTeams, setSelectedTournamentTeams] = useState<
    string[]
  >([]);
  const [selectedHistoryMatch, setSelectedHistoryMatch] =
    useState<Match | null>(null);

  // Form states
  const [newTeamName, setNewTeamName] = useState("");
  const [newTeamShort, setNewTeamShort] = useState("");
  const [newPlayerName, setNewPlayerName] = useState("");
  const [newPlayerTeam, setNewPlayerTeam] = useState("");
  const [newPlayerRole, setNewPlayerRole] = useState<PlayerRole>("batsman");
  const [newPlayerJersey, setNewPlayerJersey] = useState("");

  // Match form
  const [matchTeamA, setMatchTeamA] = useState("");
  const [matchTeamB, setMatchTeamB] = useState("");
  const [matchOvers, setMatchOvers] = useState("20");
  const [matchVenue, setMatchVenue] = useState("");

  // Redirect non-admins
  useEffect(() => {
    // Wait until auth + role are fully resolved to avoid false redirects
    if (authLoading) return;
    if (isAuthenticated && role === null) return;

    if (!isAuthenticated) {
      navigate("/auth");
      return;
    }

    if (!isAdmin) {
      toast.error("Access denied. Admin privileges required.");
      navigate("/");
    }
  }, [authLoading, isAuthenticated, isAdmin, role, navigate]);

  useEffect(() => {
    // Ensure we fetch once admin status is confirmed (isAdmin may arrive after session)
    if (authLoading) return;
    if (isAuthenticated && isAdmin) {
      fetchData();
    }
  }, [authLoading, isAuthenticated, isAdmin]);

  // The spinner is for the first load only: showing it on refresh would
  // unmount the scoring panel after every ball.
  const fetchData = async () => {
    const [
      teamsRes,
      playersRes,
      matchesRes,
      tournamentsRes,
      tournamentTeamsRes,
    ] = await Promise.all([
      supabase.from("teams").select("*").order("name"),
      supabase.from("players").select("*").order("name"),
      supabase
        .from("matches")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase
        .from("tournaments")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase.from("tournament_teams").select("*"),
    ]);

    setTeams((teamsRes.data || []) as Team[]);
    setPlayers((playersRes.data || []) as Player[]);
    setMatches((matchesRes.data || []) as Match[]);
    setTournaments((tournamentsRes.data || []) as Tournament[]);
    setTournamentTeams(tournamentTeamsRes.data || []);
    setLoading(false);
  };

  const handleCreateTournament = async () => {
    if (!tournamentName.trim()) {
      toast.error("Please enter tournament name");
      return;
    }

    if (selectedTournamentTeams.length < 2) {
      toast.error("Select at least 2 teams for the tournament");
      return;
    }

    // Create tournament
    const { data: tournamentData, error: tournamentError } = await supabase
      .from("tournaments")
      .insert({
        name: tournamentName.trim(),
        format: tournamentFormat,
        overs_per_match: parseInt(tournamentOvers) || 20,
        venue: tournamentVenue.trim() || null,
        description: tournamentDescription.trim() || null,
        status: "draft",
      })
      .select()
      .single();

    if (tournamentError) {
      toast.error(tournamentError.message);
      return;
    }

    // Add teams to tournament with group assignments for group+knockout format
    const teamInserts = selectedTournamentTeams.map((teamId, index) => {
      let groupName = null;
      if (tournamentFormat === "group_knockout") {
        const groupSize = Math.min(
          4,
          Math.ceil(selectedTournamentTeams.length / 2),
        );
        const groupIndex = Math.floor(index / groupSize);
        groupName = String.fromCharCode(65 + groupIndex); // A, B, C...
      }
      return {
        tournament_id: tournamentData.id,
        team_id: teamId,
        group_name: groupName,
      };
    });

    const { error: teamsError } = await supabase
      .from("tournament_teams")
      .insert(teamInserts);

    if (teamsError) {
      toast.error(teamsError.message);
      return;
    }

    // Generate fixtures based on tournament format
    const fixtures = generateFixtures(
      selectedTournamentTeams,
      tournamentFormat,
    );

    if (fixtures.length > 0) {
      const matchInserts = fixtures.map((fixture) => ({
        team_a_id: fixture.team_a_id,
        team_b_id: fixture.team_b_id,
        total_overs: parseInt(tournamentOvers) || 20,
        venue: tournamentVenue.trim() || null,
        status: "scheduled" as const,
        tournament_id: tournamentData.id,
      }));

      const { error: matchesError } = await supabase
        .from("matches")
        .insert(matchInserts);

      if (matchesError) {
        toast.error(
          "Tournament created but failed to generate fixtures: " +
            matchesError.message,
        );
      } else {
        toast.success(`Tournament created with ${fixtures.length} fixtures!`);
      }
    } else {
      toast.success("Tournament created!");
    }

    setTournamentName("");
    setTournamentVenue("");
    setTournamentDescription("");
    setSelectedTournamentTeams([]);
    fetchData();
  };

  const handleCreateKnockoutStage = async (tournamentId: string) => {
    const tournament = tournaments.find((t) => t.id === tournamentId);
    if (!tournament) return;

    try {
      const matchCount = await createKnockoutMatches(
        tournamentId,
        tournamentStandings,
        tournament.overs_per_match,
        tournament.venue,
      );

      toast.success(`Created ${matchCount} knockout matches!`);
      fetchData();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to create knockout matches",
      );
    }
  };

  const handleDeleteTournament = async (tournamentId: string) => {
    // Delete all ball events for tournament matches first
    const tournamentMatches = matches.filter(
      (m) => m.tournament_id === tournamentId,
    );
    for (const match of tournamentMatches) {
      await supabase.from("ball_events").delete().eq("match_id", match.id);
    }

    // Delete tournament matches
    await supabase.from("matches").delete().eq("tournament_id", tournamentId);

    // Delete tournament teams
    await supabase
      .from("tournament_teams")
      .delete()
      .eq("tournament_id", tournamentId);

    // Delete tournament
    const { error } = await supabase
      .from("tournaments")
      .delete()
      .eq("id", tournamentId);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Tournament deleted successfully");
    setActiveTournament(null);
    fetchData();
  };

  const handleStartTournament = async (tournamentId: string) => {
    const { error } = await supabase
      .from("tournaments")
      .update({ status: "active" })
      .eq("id", tournamentId);

    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Tournament started!");
    fetchData();
  };

  const loadTournamentStandings = async (tournamentId: string) => {
    // Fetch tournament teams
    const { data: ttData } = await supabase
      .from("tournament_teams")
      .select("*")
      .eq("tournament_id", tournamentId);

    if (!ttData || ttData.length === 0) {
      setTournamentStandings([]);
      return;
    }

    const teamIds = ttData.map((t) => t.team_id);

    // Fetch teams, matches, and tournament data
    const [teamsRes, matchesRes, tournamentRes] = await Promise.all([
      supabase.from("teams").select("*").in("id", teamIds),
      supabase.from("matches").select("*").eq("tournament_id", tournamentId),
      supabase.from("tournaments").select("*").eq("id", tournamentId).single(),
    ]);

    const tournamentTeams = (teamsRes.data || []) as Team[];
    const allTournamentMatches = (matchesRes.data || []) as Match[];
    const tournament = tournamentRes.data as Tournament;

    if (!tournament) return;

    // Only consider completed matches for standings
    const completedMatches = allTournamentMatches.filter(
      (m) => m.status === "completed" && !m.is_super_over,
    );

    // Initialize standings
    const standingsMap = new Map<string, TeamStanding>();

    tournamentTeams.forEach((team) => {
      const tt = ttData.find((t) => t.team_id === team.id);
      standingsMap.set(team.id, {
        team_id: team.id,
        team_name: team.name,
        team_short_name: team.short_name,
        played: 0,
        won: 0,
        lost: 0,
        tied: 0,
        no_result: 0,
        points: 0,
        runs_scored: 0,
        overs_faced: 0,
        runs_conceded: 0,
        overs_bowled: 0,
        nrr: 0,
        group_name: tt?.group_name,
      });
    });

    // Process each completed match
    for (const match of completedMatches) {
      const teamAStanding = standingsMap.get(match.team_a_id);
      const teamBStanding = standingsMap.get(match.team_b_id);

      if (!teamAStanding || !teamBStanding) continue;

      // Fetch ball events for this match
      const { data: ballEvents } = await supabase
        .from("ball_events")
        .select("*")
        .eq("match_id", match.id)
        .eq("is_deleted", false);

      if (!ballEvents || ballEvents.length === 0) {
        // If no ball events, just mark as played
        teamAStanding.played++;
        teamBStanding.played++;
        continue;
      }

      // Determine batting order
      const battingFirstId =
        match.toss_decision === "bat"
          ? match.toss_winner_id
          : match.toss_winner_id === match.team_a_id
            ? match.team_b_id
            : match.team_a_id;

      const battingSecondId =
        battingFirstId === match.team_a_id ? match.team_b_id : match.team_a_id;

      // Calculate innings data
      const innings1Balls = ballEvents.filter((b) => b.innings === 1);
      const innings2Balls = ballEvents.filter((b) => b.innings === 2);

      const innings1Runs = innings1Balls.reduce(
        (sum, b) => sum + b.runs + b.extras_runs,
        0,
      );
      const innings1LegalBalls = innings1Balls.filter(
        (b) => b.is_legal_delivery,
      ).length;
      const innings1Wickets = innings1Balls.filter((b) => b.is_wicket).length;

      const innings2Runs = innings2Balls.reduce(
        (sum, b) => sum + b.runs + b.extras_runs,
        0,
      );
      const innings2LegalBalls = innings2Balls.filter(
        (b) => b.is_legal_delivery,
      ).length;
      const innings2Wickets = innings2Balls.filter((b) => b.is_wicket).length;

      // Calculate overs faced (if all out, use full overs)
      const maxBalls = match.total_overs * 6;
      const allOut = (teamId: string, wickets: number) =>
        wickets >=
        matchWicketLimit(
          match,
          teamId,
          players.filter((p) => p.team_id === teamId).length,
        );
      const team1OversFaced = allOut(battingFirstId, innings1Wickets)
        ? maxBalls
        : innings1LegalBalls;
      const team2OversFaced = allOut(battingSecondId, innings2Wickets)
        ? maxBalls
        : innings2LegalBalls;

      // Update standings for both teams
      const battingFirstStanding = standingsMap.get(battingFirstId!);
      const battingSecondStanding = standingsMap.get(battingSecondId!);

      if (battingFirstStanding && battingSecondStanding) {
        // Update match counts
        battingFirstStanding.played++;
        battingSecondStanding.played++;

        // Update runs and overs
        battingFirstStanding.runs_scored += innings1Runs;
        battingFirstStanding.overs_faced += team1OversFaced;
        battingFirstStanding.runs_conceded += innings2Runs;
        battingFirstStanding.overs_bowled += team2OversFaced;

        battingSecondStanding.runs_scored += innings2Runs;
        battingSecondStanding.overs_faced += team2OversFaced;
        battingSecondStanding.runs_conceded += innings1Runs;
        battingSecondStanding.overs_bowled += team1OversFaced;

        // Update points based on result
        if (match.result === "won" && match.winner_team_id) {
          if (match.winner_team_id === battingFirstId) {
            battingFirstStanding.won++;
            battingFirstStanding.points += tournament.win_points;
            battingSecondStanding.lost++;
            battingSecondStanding.points += tournament.loss_points;
          } else {
            battingSecondStanding.won++;
            battingSecondStanding.points += tournament.win_points;
            battingFirstStanding.lost++;
            battingFirstStanding.points += tournament.loss_points;
          }
        } else if (match.result === "tied" || match.result === "super_over") {
          battingFirstStanding.tied++;
          battingFirstStanding.points += tournament.tie_points;
          battingSecondStanding.tied++;
          battingSecondStanding.points += tournament.tie_points;
        } else if (match.result === "no_result") {
          battingFirstStanding.no_result++;
          battingFirstStanding.points += tournament.no_result_points;
          battingSecondStanding.no_result++;
          battingSecondStanding.points += tournament.no_result_points;
        }
      }
    }

    // Calculate NRR for each team
    standingsMap.forEach((standing) => {
      const oversFaced = standing.overs_faced / 6;
      const oversBowled = standing.overs_bowled / 6;

      if (oversFaced > 0 && oversBowled > 0) {
        const scoringRate = standing.runs_scored / oversFaced;
        const concedingRate = standing.runs_conceded / oversBowled;
        standing.nrr = scoringRate - concedingRate;
      } else {
        standing.nrr = 0;
      }
    });

    // Sort standings by points, then NRR
    const sortedStandings = Array.from(standingsMap.values()).sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      return b.nrr - a.nrr;
    });

    setTournamentStandings(sortedStandings);
  };

  const handleCreateTeam = async () => {
    if (!newTeamName.trim() || !newTeamShort.trim()) {
      toast.error("Please enter team name and short name");
      return;
    }

    const { error } = await supabase.from("teams").insert({
      name: newTeamName.trim(),
      short_name: newTeamShort.trim().toUpperCase(),
    });

    if (error) {
      toast.error(error.message);
      return;
    }

    toast.success("Team created!");
    setNewTeamName("");
    setNewTeamShort("");
    fetchData();
  };

  const handleCreatePlayer = async () => {
    if (!newPlayerName.trim() || !newPlayerTeam) {
      toast.error("Please enter player name and select team");
      return;
    }

    const { error } = await supabase.from("players").insert({
      name: newPlayerName.trim(),
      team_id: newPlayerTeam,
      role: newPlayerRole,
      jersey_number: newPlayerJersey ? parseInt(newPlayerJersey) : null,
    });

    if (error) {
      toast.error(error.message);
      return;
    }

    toast.success("Player added!");
    setNewPlayerName("");
    setNewPlayerJersey("");
    fetchData();
  };

  const handleCreateMatch = async () => {
    if (!matchTeamA || !matchTeamB) {
      toast.error("Please select both teams");
      return;
    }
    if (matchTeamA === matchTeamB) {
      toast.error("Teams must be different");
      return;
    }

    const { error } = await supabase.from("matches").insert({
      team_a_id: matchTeamA,
      team_b_id: matchTeamB,
      total_overs: parseInt(matchOvers) || 20,
      venue: matchVenue.trim() || null,
      status: "scheduled",
    });

    if (error) {
      toast.error(error.message);
      return;
    }

    toast.success("Match created!");
    setMatchTeamA("");
    setMatchTeamB("");
    setMatchVenue("");
    fetchData();
  };

  const handleStartMatch = async (
    matchId: string,
    tossWinnerId: string,
    tossDecision: "bat" | "bowl",
  ) => {
    const { error } = await supabase
      .from("matches")
      .update({
        status: "live",
        toss_winner_id: tossWinnerId,
        toss_decision: tossDecision,
        current_innings: 1,
      })
      .eq("id", matchId);

    if (error) {
      toast.error(error.message);
      return;
    }

    toast.success("Match started!");
    setActiveMatch(matchId);
    fetchData();
  };

  const handleDeleteTeam = async (teamId: string) => {
    const teamPlayers = players.filter((p) => p.team_id === teamId);
    const teamMatches = matches.filter(
      (m) => m.team_a_id === teamId || m.team_b_id === teamId,
    );

    if (teamPlayers.length > 0 || teamMatches.length > 0) {
      toast.error("Cannot delete team with players or matches");
      return;
    }

    const { error } = await supabase.from("teams").delete().eq("id", teamId);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Team deleted");
    fetchData();
  };

  const handleDeletePlayer = async (playerId: string) => {
    const { error } = await supabase
      .from("players")
      .delete()
      .eq("id", playerId);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Player deleted");
    fetchData();
  };

  const handleDeleteMatch = async (matchId: string) => {
    // Delete ball events first
    await supabase.from("ball_events").delete().eq("match_id", matchId);

    const { error } = await supabase.from("matches").delete().eq("id", matchId);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Match deleted");
    fetchData();
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-12 h-12 animate-spin text-primary" />
      </div>
    );
  }

  const liveMatches = matches.filter(
    (m) => m.status === "live" && !m.is_super_over,
  );
  const superOverMatches = matches.filter(
    (m) => m.status === "live" && m.is_super_over,
  );
  const scheduledMatches = matches.filter((m) => m.status === "scheduled");
  const completedMatches = matches.filter((m) => m.status === "completed");

  return (
    <div className="app-surface min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card/50 sticky top-0 z-10">
        <div className="container py-2 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => navigate("/")}>
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <h1 className="font-display text-2xl font-bold">Manage matches</h1>
          </div>
          <AppearanceButton />
        </div>
      </header>

      <main className="container py-3 md:py-6">
        {/* Active Scoring Session */}
        {activeMatch && (
          <ActiveScoringSession
            matchId={activeMatch}
            teams={teams}
            allPlayers={players}
            onClose={() => setActiveMatch(null)}
            onRefresh={() => {
              fetchData();
              if (activeTournament) {
                loadTournamentStandings(activeTournament);
              }
            }}
          />
        )}

        {/* Active Tournament View */}
        {activeTournament && !activeMatch && (
          <div className="space-y-6">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setActiveTournament(null)}
              >
                <ArrowLeft className="w-5 h-5" />
              </Button>
              <h2 className="font-display text-2xl font-bold">
                {tournaments.find((t) => t.id === activeTournament)?.name}
              </h2>
              <div className="flex gap-2">
                {tournaments.find((t) => t.id === activeTournament)?.status ===
                  "draft" && (
                  <Button
                    onClick={() => handleStartTournament(activeTournament)}
                  >
                    <Play className="w-4 h-4 mr-2" /> Start Tournament
                  </Button>
                )}
                {tournaments.find((t) => t.id === activeTournament)?.format ===
                  "group_knockout" &&
                  tournaments.find((t) => t.id === activeTournament)?.status ===
                    "active" &&
                  isGroupStageComplete(
                    activeTournament,
                    matches,
                    tournamentTeams.filter(
                      (tt) => tt.tournament_id === activeTournament,
                    ),
                  ) && (
                    <Button
                      onClick={() =>
                        handleCreateKnockoutStage(activeTournament)
                      }
                    >
                      <Trophy className="w-4 h-4 mr-2" /> Create Knockout Stage
                    </Button>
                  )}
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="destructive" size="sm">
                      <Trash2 className="w-4 h-4 mr-2" /> Delete Tournament
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete Tournament?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This will permanently delete the tournament "
                        {
                          tournaments.find((t) => t.id === activeTournament)
                            ?.name
                        }
                        " and all its matches. This action cannot be undone.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction
                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        onClick={() => handleDeleteTournament(activeTournament)}
                      >
                        Delete Tournament
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </div>

            <Tabs defaultValue="standings" className="space-y-4">
              <TabsList>
                <TabsTrigger value="standings">Points Table</TabsTrigger>
                <TabsTrigger value="fixtures">Fixtures</TabsTrigger>
              </TabsList>

              <TabsContent value="standings">
                <PointsTable standings={tournamentStandings} />
              </TabsContent>

              <TabsContent value="fixtures">
                <TournamentFixtures
                  tournamentId={activeTournament}
                  teams={teams}
                  matches={matches.filter(
                    (m) => m.tournament_id === activeTournament,
                  )}
                  onMatchStart={(matchId, tossWinner, decision) => {
                    handleStartMatch(matchId, tossWinner, decision);
                    setActiveMatch(matchId);
                  }}
                  onMatchDelete={handleDeleteMatch}
                />
              </TabsContent>
            </Tabs>
          </div>
        )}

        {!activeMatch && !activeTournament && (
          <Tabs defaultValue="matches" className="space-y-6">
            <TabsList className="flex h-auto w-full max-w-2xl justify-start gap-1 overflow-x-auto [&>*]:flex-1">
              <TabsTrigger value="matches">Matches</TabsTrigger>
              <TabsTrigger value="tournaments">Tournaments</TabsTrigger>
              <TabsTrigger value="teams">Teams</TabsTrigger>
              <TabsTrigger value="players">Players</TabsTrigger>
              <TabsTrigger value="users" className="flex items-center gap-1">
                <Shield className="w-3 h-3" />
                Users
              </TabsTrigger>
            </TabsList>

            {/* Matches Tab */}
            <TabsContent value="matches" className="space-y-6">
              {/* Create Match */}
              <Card className="admin-panel">
                <CardHeader>
                  <CardTitle className="font-display text-xl flex items-center gap-2">
                    <Trophy className="w-5 h-5 text-primary" />
                    Create New Match
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Team A</label>
                      <Select value={matchTeamA} onValueChange={setMatchTeamA}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select team" />
                        </SelectTrigger>
                        <SelectContent>
                          {teams.map((t) => (
                            <SelectItem key={t.id} value={t.id}>
                              {t.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Team B</label>
                      <Select value={matchTeamB} onValueChange={setMatchTeamB}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select team" />
                        </SelectTrigger>
                        <SelectContent>
                          {teams
                            .filter((t) => t.id !== matchTeamA)
                            .map((t) => (
                              <SelectItem key={t.id} value={t.id}>
                                {t.name}
                              </SelectItem>
                            ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Overs</label>
                      <div className="flex gap-2">
                        <Select
                          value={
                            ["5", "10", "20", "50"].includes(matchOvers)
                              ? matchOvers
                              : "custom"
                          }
                          onValueChange={(val) => {
                            if (val === "custom") {
                              setMatchOvers("");
                            } else {
                              setMatchOvers(val);
                            }
                          }}
                        >
                          <SelectTrigger className="flex-1">
                            <SelectValue placeholder="Select overs" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="5">5 Overs</SelectItem>
                            <SelectItem value="10">10 Overs</SelectItem>
                            <SelectItem value="20">20 Overs (T20)</SelectItem>
                            <SelectItem value="50">50 Overs (ODI)</SelectItem>
                            <SelectItem value="custom">Custom</SelectItem>
                          </SelectContent>
                        </Select>
                        {!["5", "10", "20", "50"].includes(matchOvers) && (
                          <Input
                            type="number"
                            min="1"
                            max="100"
                            placeholder="Overs"
                            className="w-24"
                            value={matchOvers}
                            onChange={(e) => setMatchOvers(e.target.value)}
                          />
                        )}
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Venue</label>
                      <Input
                        placeholder="Stadium name"
                        value={matchVenue}
                        onChange={(e) => setMatchVenue(e.target.value)}
                      />
                    </div>
                  </div>
                  <Button
                    onClick={handleCreateMatch}
                    disabled={teams.length < 2}
                  >
                    <Plus className="w-4 h-4 mr-2" /> Create Match
                  </Button>
                  {teams.length < 2 && (
                    <p className="text-sm text-muted-foreground">
                      Create at least 2 teams first
                    </p>
                  )}
                </CardContent>
              </Card>

              {/* Live Matches */}
              {liveMatches.length > 0 && (
                <div className="space-y-4">
                  <h2 className="font-display text-xl font-bold flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-live animate-pulse" />
                    Live Matches
                  </h2>
                  {liveMatches.map((match) => {
                    const teamA = teams.find((t) => t.id === match.team_a_id);
                    const teamB = teams.find((t) => t.id === match.team_b_id);
                    return (
                      <Card key={match.id} className="score-card">
                        <CardContent className="pt-4">
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                              <h3 className="font-display font-bold">
                                {teamA?.short_name} vs {teamB?.short_name}
                              </h3>
                              <p className="text-sm text-muted-foreground">
                                {match.venue}
                              </p>
                            </div>
                            <div className="flex gap-2">
                              <Button onClick={() => setActiveMatch(match.id)}>
                                <Play className="w-4 h-4 mr-2" /> Continue
                                Scoring
                              </Button>
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="text-destructive hover:text-destructive hover:bg-destructive/10"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>
                                      Delete Live Match?
                                    </AlertDialogTitle>
                                    <AlertDialogDescription>
                                      This will permanently delete the match
                                      between {teamA?.name} and {teamB?.name},
                                      including all ball-by-ball data. This
                                      action cannot be undone.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>
                                      Cancel
                                    </AlertDialogCancel>
                                    <AlertDialogAction
                                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                      onClick={() =>
                                        handleDeleteMatch(match.id)
                                      }
                                    >
                                      Delete Match
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}

              {/* Scheduled Matches */}
              {scheduledMatches.length > 0 && (
                <div className="space-y-4">
                  <h2 className="font-display text-xl font-bold">
                    Scheduled Matches
                  </h2>
                  {scheduledMatches.map((match) => {
                    const teamA = teams.find((t) => t.id === match.team_a_id);
                    const teamB = teams.find((t) => t.id === match.team_b_id);
                    return (
                      <MatchStartCard
                        key={match.id}
                        match={match}
                        teamA={teamA!}
                        teamB={teamB!}
                        onStart={handleStartMatch}
                        onDelete={handleDeleteMatch}
                      />
                    );
                  })}
                </div>
              )}

              {/* Super Over Matches */}
              {superOverMatches.length > 0 && (
                <div className="space-y-4">
                  <h2 className="font-display text-xl font-bold flex items-center gap-2">
                    <Zap className="w-5 h-5 text-primary" />
                    Super Over In Progress
                  </h2>
                  {superOverMatches.map((match) => {
                    const teamA = teams.find((t) => t.id === match.team_a_id);
                    const teamB = teams.find((t) => t.id === match.team_b_id);
                    return (
                      <Card
                        key={match.id}
                        className="score-card border-primary"
                      >
                        <CardContent className="pt-4">
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex items-center gap-3">
                              <Zap className="w-5 h-5 text-primary" />
                              <div>
                                <h3 className="font-display font-bold">
                                  {teamA?.short_name} vs {teamB?.short_name}
                                </h3>
                                <p className="text-sm text-primary">
                                  Super Over
                                </p>
                              </div>
                            </div>
                            <Button onClick={() => setActiveMatch(match.id)}>
                              <Play className="w-4 h-4 mr-2" /> Continue Super
                              Over
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}

              {/* Match History */}
              {completedMatches.length > 0 && (
                <div className="space-y-4">
                  <h2 className="font-display text-xl font-bold flex items-center gap-2">
                    <History className="w-5 h-5 text-muted-foreground" />
                    Match History
                  </h2>
                  {completedMatches.map((match) => {
                    const teamA = teams.find((t) => t.id === match.team_a_id);
                    const teamB = teams.find((t) => t.id === match.team_b_id);
                    const winner = match.winner_team_id
                      ? teams.find((t) => t.id === match.winner_team_id)
                      : null;

                    return (
                      <Card
                        key={match.id}
                        className="score-card bg-muted/30 cursor-pointer hover:bg-muted/50 transition-colors"
                        onClick={() => setSelectedHistoryMatch(match)}
                      >
                        <CardContent className="pt-4">
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex items-center gap-4">
                              <div>
                                <h3 className="font-display font-bold">
                                  {teamA?.short_name} vs {teamB?.short_name}
                                </h3>
                                <div className="flex items-center gap-2 mt-1">
                                  {match.result === "tied" && (
                                    <span className="inline-flex items-center gap-1 text-sm text-primary bg-muted px-2 py-0.5 rounded-full">
                                      <Equal className="w-3 h-3" />
                                      Match Tied
                                    </span>
                                  )}
                                  {match.result === "super_over" && (
                                    <span className="inline-flex items-center gap-1 text-sm text-primary bg-muted px-2 py-0.5 rounded-full">
                                      <Zap className="w-3 h-3" />
                                      Decided by Super Over
                                    </span>
                                  )}
                                  {match.result === "won" && winner && (
                                    <span className="inline-flex items-center gap-1 text-sm text-foreground bg-secondary px-2 py-0.5 rounded-full">
                                      <Trophy className="w-3 h-3" />
                                      {winner.short_name} Won
                                    </span>
                                  )}
                                  {!match.result && (
                                    <span className="text-sm text-muted-foreground">
                                      Completed
                                    </span>
                                  )}
                                  {match.is_super_over && (
                                    <span className="text-xs text-muted-foreground">
                                      (Super Over)
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedHistoryMatch(match);
                                }}
                              >
                                <Eye className="w-4 h-4 mr-2" /> View Details
                              </Button>
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="text-destructive hover:text-destructive hover:bg-destructive/10"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>
                                      Delete Completed Match?
                                    </AlertDialogTitle>
                                    <AlertDialogDescription>
                                      This will permanently delete the match
                                      between {teamA?.name} and {teamB?.name},
                                      including all ball-by-ball data.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>
                                      Cancel
                                    </AlertDialogCancel>
                                    <AlertDialogAction
                                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                      onClick={() =>
                                        handleDeleteMatch(match.id)
                                      }
                                    >
                                      Delete
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}

              {/* Match Summary Modal */}
              <MatchSummaryModal
                match={selectedHistoryMatch}
                teams={teams}
                open={!!selectedHistoryMatch}
                onClose={() => setSelectedHistoryMatch(null)}
              />
            </TabsContent>

            {/* Tournaments Tab */}
            <TabsContent value="tournaments" className="space-y-6">
              {/* Create Tournament */}
              <Card className="admin-panel">
                <CardHeader>
                  <CardTitle className="font-display text-xl flex items-center gap-2">
                    <Award className="w-5 h-5 text-primary" />
                    Create New Tournament
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">
                        Tournament Name
                      </label>
                      <Input
                        placeholder="e.g., Summer League 2025"
                        value={tournamentName}
                        onChange={(e) => setTournamentName(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Format</label>
                      <Select
                        value={tournamentFormat}
                        onValueChange={(val) =>
                          setTournamentFormat(val as TournamentFormat)
                        }
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select format" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="league">League</SelectItem>
                          <SelectItem value="round_robin">
                            Round Robin
                          </SelectItem>
                          <SelectItem value="knockout">Knockout</SelectItem>
                          <SelectItem value="group_knockout">
                            Group + Knockout
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">
                        Overs Per Match
                      </label>
                      <div className="flex gap-2">
                        <Select
                          value={
                            ["5", "10", "20", "50"].includes(tournamentOvers)
                              ? tournamentOvers
                              : "custom"
                          }
                          onValueChange={(val) => {
                            if (val === "custom") {
                              setTournamentOvers("");
                            } else {
                              setTournamentOvers(val);
                            }
                          }}
                        >
                          <SelectTrigger className="flex-1">
                            <SelectValue placeholder="Select overs" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="5">5 Overs</SelectItem>
                            <SelectItem value="10">10 Overs</SelectItem>
                            <SelectItem value="20">20 Overs (T20)</SelectItem>
                            <SelectItem value="50">50 Overs (ODI)</SelectItem>
                            <SelectItem value="custom">Custom</SelectItem>
                          </SelectContent>
                        </Select>
                        {!["5", "10", "20", "50"].includes(tournamentOvers) && (
                          <Input
                            type="number"
                            min="1"
                            max="100"
                            placeholder="Overs"
                            className="w-24"
                            value={tournamentOvers}
                            onChange={(e) => setTournamentOvers(e.target.value)}
                          />
                        )}
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">
                        Venue (Optional)
                      </label>
                      <Input
                        placeholder="Stadium name"
                        value={tournamentVenue}
                        onChange={(e) => setTournamentVenue(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2 md:col-span-2">
                      <label className="text-sm font-medium">
                        Description (Optional)
                      </label>
                      <Textarea
                        placeholder="Tournament description..."
                        value={tournamentDescription}
                        onChange={(e) =>
                          setTournamentDescription(e.target.value)
                        }
                        rows={2}
                      />
                    </div>
                  </div>

                  {/* Team Selection */}
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Select Teams</label>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                      {teams.map((team) => (
                        <div
                          key={team.id}
                          className={`flex items-center gap-2 p-2 rounded-lg border cursor-pointer transition-colors ${
                            selectedTournamentTeams.includes(team.id)
                              ? "border-primary bg-primary/10"
                              : "border-border hover:bg-muted/50"
                          }`}
                          onClick={() => {
                            setSelectedTournamentTeams((prev) =>
                              prev.includes(team.id)
                                ? prev.filter((id) => id !== team.id)
                                : [...prev, team.id],
                            );
                          }}
                        >
                          <Checkbox
                            checked={selectedTournamentTeams.includes(team.id)}
                            onCheckedChange={() => {}}
                          />
                          <span className="text-sm font-medium">
                            {team.short_name}
                          </span>
                        </div>
                      ))}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {selectedTournamentTeams.length} teams selected
                    </p>
                  </div>

                  <Button
                    onClick={handleCreateTournament}
                    disabled={teams.length < 2}
                  >
                    <Plus className="w-4 h-4 mr-2" /> Create Tournament
                  </Button>
                  {teams.length < 2 && (
                    <p className="text-sm text-muted-foreground">
                      Create at least 2 teams first
                    </p>
                  )}
                </CardContent>
              </Card>

              {/* Active Tournaments */}
              {tournaments.filter((t) => t.status === "active").length > 0 && (
                <div className="space-y-4">
                  <h2 className="font-display text-xl font-bold flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-green-500 animate-pulse" />
                    Active Tournaments
                  </h2>
                  <div className="grid gap-4 md:grid-cols-2">
                    {tournaments
                      .filter((t) => t.status === "active")
                      .map((tournament) => {
                        const tournamentMatchCount = matches.filter(
                          (m) => m.tournament_id === tournament.id,
                        ).length;
                        return (
                          <TournamentCard
                            key={tournament.id}
                            tournament={tournament}
                            teamCount={0}
                            matchCount={tournamentMatchCount}
                            onView={(id) => {
                              setActiveTournament(id);
                              loadTournamentStandings(id);
                            }}
                            onManage={(id) => {
                              setActiveTournament(id);
                              loadTournamentStandings(id);
                            }}
                          />
                        );
                      })}
                  </div>
                </div>
              )}

              {/* Draft Tournaments */}
              {tournaments.filter((t) => t.status === "draft").length > 0 && (
                <div className="space-y-4">
                  <h2 className="font-display text-xl font-bold">
                    Draft Tournaments
                  </h2>
                  <div className="grid gap-4 md:grid-cols-2">
                    {tournaments
                      .filter((t) => t.status === "draft")
                      .map((tournament) => {
                        const tournamentMatchCount = matches.filter(
                          (m) => m.tournament_id === tournament.id,
                        ).length;
                        return (
                          <TournamentCard
                            key={tournament.id}
                            tournament={tournament}
                            teamCount={0}
                            matchCount={tournamentMatchCount}
                            onView={(id) => {
                              setActiveTournament(id);
                              loadTournamentStandings(id);
                            }}
                            onManage={(id) => {
                              setActiveTournament(id);
                              loadTournamentStandings(id);
                            }}
                            onDelete={handleDeleteTournament}
                          />
                        );
                      })}
                  </div>
                </div>
              )}

              {/* Completed Tournaments */}
              {tournaments.filter((t) => t.status === "completed").length >
                0 && (
                <div className="space-y-4">
                  <h2 className="font-display text-xl font-bold flex items-center gap-2">
                    <Trophy className="w-5 h-5 text-primary" />
                    Completed Tournaments
                  </h2>
                  <div className="grid gap-4 md:grid-cols-2">
                    {tournaments
                      .filter((t) => t.status === "completed")
                      .map((tournament) => {
                        const tournamentMatchCount = matches.filter(
                          (m) => m.tournament_id === tournament.id,
                        ).length;
                        return (
                          <TournamentCard
                            key={tournament.id}
                            tournament={tournament}
                            teamCount={0}
                            matchCount={tournamentMatchCount}
                            onView={(id) => {
                              setActiveTournament(id);
                              loadTournamentStandings(id);
                            }}
                          />
                        );
                      })}
                  </div>
                </div>
              )}

              {tournaments.length === 0 && (
                <p className="text-center text-muted-foreground py-8">
                  No tournaments yet. Create your first tournament above!
                </p>
              )}
            </TabsContent>

            {/* Teams Tab */}
            <TabsContent value="teams" className="space-y-6">
              <Card className="admin-panel">
                <CardHeader>
                  <CardTitle className="font-display text-xl flex items-center gap-2">
                    <Users className="w-5 h-5 text-primary" />
                    Create Team
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Team Name</label>
                      <Input
                        placeholder="Mumbai Indians"
                        value={newTeamName}
                        onChange={(e) => setNewTeamName(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">
                        Short Name (3-4 chars)
                      </label>
                      <Input
                        placeholder="MI"
                        maxLength={4}
                        value={newTeamShort}
                        onChange={(e) =>
                          setNewTeamShort(e.target.value.toUpperCase())
                        }
                      />
                    </div>
                  </div>
                  <Button onClick={handleCreateTeam}>
                    <Plus className="w-4 h-4 mr-2" /> Create Team
                  </Button>
                </CardContent>
              </Card>

              {/* Team List */}
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {teams.map((team) => {
                  const teamPlayerCount = players.filter(
                    (p) => p.team_id === team.id,
                  ).length;
                  const teamMatchCount = matches.filter(
                    (m) => m.team_a_id === team.id || m.team_b_id === team.id,
                  ).length;
                  const canDelete =
                    teamPlayerCount === 0 && teamMatchCount === 0;

                  return (
                    <Card key={team.id} className="score-card">
                      <CardContent className="pt-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="team-logo w-12 h-12">
                              <span className="font-display font-bold">
                                {team.short_name.substring(0, 2)}
                              </span>
                            </div>
                            <div>
                              <h3 className="font-display font-bold">
                                {team.name}
                              </h3>
                              <p className="text-sm text-muted-foreground">
                                {teamPlayerCount} players
                              </p>
                            </div>
                          </div>
                          {canDelete ? (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="text-destructive hover:text-destructive hover:bg-destructive/10"
                              onClick={() => handleDeleteTeam(team.id)}
                              title="Delete team"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          ) : (
                            <div className="text-xs text-muted-foreground max-w-[100px] text-right">
                              Delete players first
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </TabsContent>

            {/* Players Tab */}
            <TabsContent value="players" className="space-y-6">
              <Card className="admin-panel">
                <CardHeader>
                  <CardTitle className="font-display text-xl">
                    Add Player
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Player Name</label>
                      <Input
                        placeholder="Virat Kohli"
                        value={newPlayerName}
                        onChange={(e) => setNewPlayerName(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Team</label>
                      <Select
                        value={newPlayerTeam}
                        onValueChange={setNewPlayerTeam}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select team" />
                        </SelectTrigger>
                        <SelectContent>
                          {teams.map((t) => (
                            <SelectItem key={t.id} value={t.id}>
                              {t.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Role</label>
                      <Select
                        value={newPlayerRole}
                        onValueChange={(v) => setNewPlayerRole(v as PlayerRole)}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="batsman">Batsman</SelectItem>
                          <SelectItem value="bowler">Bowler</SelectItem>
                          <SelectItem value="all_rounder">
                            All-rounder
                          </SelectItem>
                          <SelectItem value="wicket_keeper">
                            Wicket Keeper
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Jersey #</label>
                      <Input
                        type="number"
                        placeholder="18"
                        value={newPlayerJersey}
                        onChange={(e) => setNewPlayerJersey(e.target.value)}
                      />
                    </div>
                  </div>
                  <Button
                    onClick={handleCreatePlayer}
                    disabled={teams.length === 0}
                  >
                    <Plus className="w-4 h-4 mr-2" /> Add Player
                  </Button>
                </CardContent>
              </Card>

              {/* Players by Team */}
              {teams.map((team) => {
                const teamPlayers = players.filter(
                  (p) => p.team_id === team.id,
                );
                if (teamPlayers.length === 0) return null;
                return (
                  <div key={team.id} className="space-y-3">
                    <h3 className="font-display font-bold text-lg">
                      {team.name}
                    </h3>
                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
                      {teamPlayers.map((player) => (
                        <Card key={player.id} className="bg-card/50">
                          <CardContent className="py-3 px-4">
                            <div className="flex items-center justify-between">
                              <div>
                                <p className="font-medium">{player.name}</p>
                                <p className="text-xs text-muted-foreground capitalize">
                                  {player.role.replace("_", " ")}
                                </p>
                              </div>
                              <div className="flex items-center gap-2">
                                {player.jersey_number && (
                                  <span className="font-display font-bold text-primary">
                                    #{player.jersey_number}
                                  </span>
                                )}
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7 text-destructive hover:text-destructive hover:bg-destructive/10"
                                  onClick={() => handleDeletePlayer(player.id)}
                                >
                                  <Trash2 className="w-3 h-3" />
                                </Button>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  </div>
                );
              })}
            </TabsContent>

            {/* Users Tab */}
            <TabsContent value="users" className="space-y-6">
              <UserManagement />
            </TabsContent>
          </Tabs>
        )}
      </main>
    </div>
  );
}

// Match Start Card with Toss
function MatchStartCard({
  match,
  teamA,
  teamB,
  onStart,
  onDelete,
}: {
  match: Match;
  teamA: Team;
  teamB: Team;
  onStart: (
    matchId: string,
    tossWinner: string,
    decision: "bat" | "bowl",
  ) => void;
  onDelete: (matchId: string) => void;
}) {
  const [tossWinner, setTossWinner] = useState("");
  const [tossDecision, setTossDecision] = useState<"bat" | "bowl">("bat");

  return (
    <Card className="score-card">
      <CardContent className="pt-4 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-display font-bold text-lg">
              {teamA.short_name} vs {teamB.short_name}
            </h3>
            <p className="text-sm text-muted-foreground">
              {match.venue} • {match.total_overs} Overs
            </p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="text-destructive hover:text-destructive hover:bg-destructive/10"
            onClick={() => onDelete(match.id)}
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-border">
          <div className="space-y-2">
            <label className="text-sm font-medium">Toss Winner</label>
            <Select value={tossWinner} onValueChange={setTossWinner}>
              <SelectTrigger>
                <SelectValue placeholder="Who won the toss?" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={teamA.id}>{teamA.name}</SelectItem>
                <SelectItem value={teamB.id}>{teamB.name}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Elected to</label>
            <Select
              value={tossDecision}
              onValueChange={(v) => setTossDecision(v as "bat" | "bowl")}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="bat">Bat First</SelectItem>
                <SelectItem value="bowl">Bowl First</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-end">
            <Button
              className="w-full"
              onClick={() => onStart(match.id, tossWinner, tossDecision)}
              disabled={!tossWinner}
            >
              <Play className="w-4 h-4 mr-2" /> Start Match
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// Active Scoring Session
function ActiveScoringSession({
  matchId,
  teams,
  allPlayers,
  onClose,
  onRefresh,
}: {
  matchId: string;
  teams: Team[];
  allPlayers: Player[];
  onClose: () => void;
  onRefresh: () => void;
}) {
  const {
    match,
    teamA,
    teamB,
    ballEvents,
    loading,
    refetch,
    getInningsSummary,
    getRecentBalls,
    getRunRate,
    getBatsmanStats,
    getBowlerStats,
  } = useMatch(matchId);

  // Sync crowd audio playback with all viewers
  useCrowdAudioSync({
    match,
    enabled: match?.status === "live",
  });

  if (loading || !match || !teamA || !teamB) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  // Determine batting/bowling teams
  const battingTeamId =
    match.current_innings === 1
      ? match.toss_decision === "bat"
        ? match.toss_winner_id
        : match.toss_winner_id === teamA.id
          ? teamB.id
          : teamA.id
      : match.toss_decision === "bat"
        ? match.toss_winner_id === teamA.id
          ? teamB.id
          : teamA.id
        : match.toss_winner_id;

  const bowlingTeamId = battingTeamId === teamA.id ? teamB.id : teamA.id;

  const currentSummary = getInningsSummary(match.current_innings);
  const innings1Summary = getInningsSummary(1);
  const innings2Summary =
    match.current_innings === 2 ? getInningsSummary(2) : undefined;
  const recentBalls = getRecentBalls(match.current_innings);
  const lastBall = ballEvents
    .filter((b) => b.innings === match.current_innings && !b.is_deleted)
    .pop();

  // Before the second innings has a ball, Undo reaches back to the first.
  const undoBall =
    lastBall ??
    (match.current_innings === 2
      ? ballEvents.filter((b) => b.innings === 1 && !b.is_deleted).pop()
      : undefined);

  const dismissedBatsmanIds = Array.from(
    new Set(
      ballEvents
        .filter(
          (b) =>
            b.innings === match.current_innings &&
            !b.is_deleted &&
            b.is_wicket &&
            !!b.wicket_player_id,
        )
        .map((b) => b.wicket_player_id as string),
    ),
  );

  const battingTeam = battingTeamId === teamA.id ? teamA : teamB;

  return (
    <div className="mx-auto max-w-xl space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="truncate font-display text-xl font-semibold">
          {teamA.short_name} v {teamB.short_name}
          {match.status === "completed" && ", finished"}
        </h2>
        <Button variant="secondary" size="sm" onClick={onClose}>
          Exit scoring
        </Button>
      </div>

        <ScoreStrip
          match={match}
          battingTeam={battingTeam.name}
          summary={currentSummary}
          firstInnings={match.current_innings === 2 ? innings1Summary : undefined}
          runRate={getRunRate(match.current_innings)}
          balls={recentBalls}
        />

        {/* Scoring Panel */}
        <ScoringPanel
          match={match}
          players={allPlayers}
          battingTeamId={battingTeamId || ""}
          bowlingTeamId={bowlingTeamId || ""}
          dismissedBatsmanIds={dismissedBatsmanIds}
          currentInnings={match.current_innings}
          currentOver={Math.floor(currentSummary.legal_balls / 6)}
          ballsInOver={currentSummary.legal_balls % 6}
          lastBallEvent={lastBall}
          undoBall={undoBall}
          innings1Summary={innings1Summary}
          innings2Summary={innings2Summary}
          batsmanStats={getBatsmanStats(match.current_innings)}
          bowlerStats={getBowlerStats(match.current_innings)}
          onBallRecorded={() => {
            onRefresh();
            return refetch();
          }}
        />
    </div>
  );
}
