import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { match, teamA, teamB, innings1Summary, innings2Summary, battingTeamInnings1, battingTeamInnings2 } = await req.json();
    
    console.log("Received data:", JSON.stringify({
      teamA: teamA?.short_name,
      teamB: teamB?.short_name,
      battingTeamInnings1,
      battingTeamInnings2,
      currentInnings: match?.current_innings
    }));
    
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY not configured");
    }

    const currentInnings = match.current_innings;
    const currentSummary = currentInnings === 1 ? innings1Summary : innings2Summary;
    const overs = currentSummary?.legal_balls ? currentSummary.legal_balls / 6 : 0;
    const runRate = overs > 0 ? currentSummary.total_runs / overs : 0;

    // Determine batting and bowling teams for each innings
    const firstInningsBattingTeam = battingTeamInnings1 || teamA.short_name;
    const secondInningsBattingTeam = battingTeamInnings2 || teamB.short_name;
    const currentBattingTeam = currentInnings === 1 ? firstInningsBattingTeam : secondInningsBattingTeam;
    const currentBowlingTeam = currentInnings === 1 ? secondInningsBattingTeam : firstInningsBattingTeam;

    const prompt = `You are a cricket analytics expert. Analyze this match situation and provide insights.

Match: ${teamA.name} (${teamA.short_name}) vs ${teamB.name} (${teamB.short_name}) - ${match.total_overs} over match
Current Innings: ${currentInnings}

IMPORTANT TEAM CONTEXT:
- First Innings: ${firstInningsBattingTeam} batted and scored ${innings1Summary?.total_runs || 0}/${innings1Summary?.wickets || 0} (${Math.floor((innings1Summary?.legal_balls || 0) / 6)}.${(innings1Summary?.legal_balls || 0) % 6} overs)
- Currently Batting: ${currentBattingTeam}
- Currently Bowling: ${currentBowlingTeam}
${innings2Summary ? `- Second Innings: ${secondInningsBattingTeam} is batting at ${innings2Summary.total_runs}/${innings2Summary.wickets} (${Math.floor(innings2Summary.legal_balls / 6)}.${innings2Summary.legal_balls % 6} overs)` : ''}

Current Run Rate: ${runRate.toFixed(2)}
${currentInnings === 2 && innings1Summary ? `Target: ${innings1Summary.total_runs + 1} runs
${secondInningsBattingTeam} needs ${innings1Summary.total_runs + 1 - (innings2Summary?.total_runs || 0)} more runs from ${(match.total_overs * 6) - (innings2Summary?.legal_balls || 0)} balls to win` : ''}

CRITICAL: When referring to teams, use their correct names (${teamA.short_name} or ${teamB.short_name}). The team currently chasing is ${secondInningsBattingTeam}, NOT ${firstInningsBattingTeam}.

Provide a JSON response with:
1. summary: Brief match situation (1-2 sentences) - be specific about which team needs runs
2. prediction: Projected final score or result - use correct team names
3. winProbability: { teamA: number, teamB: number } where teamA=${teamA.short_name} and teamB=${teamB.short_name} (must sum to 100)
4. keyFactors: Array of 2-3 key factors affecting the match`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: "You are a cricket analyst. Always respond with valid JSON only." },
          { role: "user", content: prompt },
        ],
      }),
    });

    if (!response.ok) {
      const status = response.status;
      if (status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded" }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      throw new Error(`AI gateway error: ${status}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || "";
    
    // Parse JSON from response
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error("Invalid AI response format");
    }
    
    const rawInsights = JSON.parse(jsonMatch[0]);
    
    // Normalize winProbability to always use teamA/teamB keys
    let winProbability = { teamA: 50, teamB: 50 };
    if (rawInsights.winProbability) {
      const wp = rawInsights.winProbability;
      // Handle various possible key formats from AI
      const teamAProb = wp.teamA ?? wp.team_a ?? wp[teamA.short_name] ?? wp[teamA.name] ?? 50;
      const teamBProb = wp.teamB ?? wp.team_b ?? wp[teamB.short_name] ?? wp[teamB.name] ?? 50;
      winProbability = {
        teamA: typeof teamAProb === 'number' ? teamAProb : parseFloat(teamAProb) || 50,
        teamB: typeof teamBProb === 'number' ? teamBProb : parseFloat(teamBProb) || 50,
      };
    }
    
    const insights = {
      summary: rawInsights.summary || "Match in progress",
      prediction: rawInsights.prediction || "Analysis pending",
      winProbability,
      keyFactors: Array.isArray(rawInsights.keyFactors) ? rawInsights.keyFactors : [],
    };

    return new Response(JSON.stringify(insights), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("AI insights error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
