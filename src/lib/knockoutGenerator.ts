import { supabase } from '@/integrations/supabase/client';
import type { Match } from '@/types/cricket';
import type { TeamStanding, TournamentTeam } from '@/types/tournament';

export async function createKnockoutMatches(
  tournamentId: string,
  groupStandings: TeamStanding[],
  overs: number,
  venue?: string
) {
  // Group teams by their groups
  const groupMap = new Map<string, TeamStanding[]>();
  
  groupStandings.forEach(standing => {
    const group = standing.group_name || 'A';
    if (!groupMap.has(group)) {
      groupMap.set(group, []);
    }
    groupMap.get(group)!.push(standing);
  });

  // Sort each group by points and NRR, take top 2
  const qualifiedTeams: { teamId: string; group: string; position: number }[] = [];
  
  groupMap.forEach((teams, groupName) => {
    const sortedTeams = teams
      .sort((a, b) => {
        if (b.points !== a.points) return b.points - a.points;
        return b.nrr - a.nrr;
      })
      .slice(0, 2); // Top 2 from each group
    
    sortedTeams.forEach((team, index) => {
      qualifiedTeams.push({
        teamId: team.team_id,
        group: groupName,
        position: index + 1, // 1st or 2nd
      });
    });
  });

  if (qualifiedTeams.length < 4) {
    throw new Error('Need at least 4 qualified teams for knockout stage');
  }

  // Create semi-final matches: Group A 1st vs Group B 2nd, Group B 1st vs Group A 2nd, etc.
  const knockoutMatches = [];
  const groups = Array.from(groupMap.keys()).sort();
  
  if (groups.length >= 2) {
    // Semi-final 1: Group A winner vs Group B runner-up
    const groupA1st = qualifiedTeams.find(t => t.group === groups[0] && t.position === 1);
    const groupB2nd = qualifiedTeams.find(t => t.group === groups[1] && t.position === 2);
    
    if (groupA1st && groupB2nd) {
      knockoutMatches.push({
        team_a_id: groupA1st.teamId,
        team_b_id: groupB2nd.teamId,
        total_overs: overs,
        venue: venue || null,
        status: 'scheduled' as const,
        tournament_id: tournamentId,
      });
    }

    // Semi-final 2: Group B winner vs Group A runner-up
    const groupB1st = qualifiedTeams.find(t => t.group === groups[1] && t.position === 1);
    const groupA2nd = qualifiedTeams.find(t => t.group === groups[0] && t.position === 2);
    
    if (groupB1st && groupA2nd) {
      knockoutMatches.push({
        team_a_id: groupB1st.teamId,
        team_b_id: groupA2nd.teamId,
        total_overs: overs,
        venue: venue || null,
        status: 'scheduled' as const,
        tournament_id: tournamentId,
      });
    }

    // If more than 2 groups, create additional semi-finals
    if (groups.length > 2) {
      for (let i = 2; i < groups.length; i += 2) {
        if (i + 1 < groups.length) {
          const group1st = qualifiedTeams.find(t => t.group === groups[i] && t.position === 1);
          const group2nd = qualifiedTeams.find(t => t.group === groups[i + 1] && t.position === 2);
          
          if (group1st && group2nd) {
            knockoutMatches.push({
              team_a_id: group1st.teamId,
              team_b_id: group2nd.teamId,
              total_overs: overs,
              venue: venue || null,
              status: 'scheduled' as const,
              tournament_id: tournamentId,
            });
          }
        }
      }
    }
  }

  // Insert knockout matches
  if (knockoutMatches.length > 0) {
    const { error } = await supabase
      .from('matches')
      .insert(knockoutMatches);

    if (error) {
      throw error;
    }

    return knockoutMatches.length;
  }

  return 0;
}

export function isGroupStageComplete(
  tournamentId: string,
  matches: Pick<Match, 'tournament_id' | 'team_a_id' | 'team_b_id' | 'status'>[],
  tournamentTeams: Pick<TournamentTeam, 'team_id' | 'group_name'>[]
): boolean {
  // Get all group stage matches (matches with group info)
  const groupMatches = matches.filter(m => 
    m.tournament_id === tournamentId && 
    tournamentTeams.some(tt => 
      (tt.team_id === m.team_a_id || tt.team_id === m.team_b_id) && 
      tt.group_name
    )
  );

  // Check if all group matches are completed
  const completedGroupMatches = groupMatches.filter(m => m.status === 'completed');
  
  // Calculate expected group matches (round robin within each group)
  const groups = new Map<string, string[]>();
  tournamentTeams.forEach(tt => {
    if (tt.group_name) {
      if (!groups.has(tt.group_name)) {
        groups.set(tt.group_name, []);
      }
      groups.get(tt.group_name)!.push(tt.team_id);
    }
  });

  let expectedMatches = 0;
  groups.forEach(teamIds => {
    // Round robin: n*(n-1)/2 matches per group
    expectedMatches += (teamIds.length * (teamIds.length - 1)) / 2;
  });

  return completedGroupMatches.length >= expectedMatches;
}