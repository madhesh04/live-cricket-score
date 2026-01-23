import type { TournamentFormat } from '@/types/tournament';

export interface FixtureMatch {
  team_a_id: string;
  team_b_id: string;
  round?: number;
  group?: string;
  match_number: number;
}

export function generateFixtures(
  teamIds: string[],
  format: TournamentFormat
): FixtureMatch[] {
  switch (format) {
    case 'round_robin':
      return generateRoundRobinFixtures(teamIds);
    case 'league':
      return generateLeagueFixtures(teamIds);
    case 'knockout':
      return generateKnockoutFixtures(teamIds);
    case 'group_knockout':
      return generateGroupKnockoutFixtures(teamIds);
    default:
      return [];
  }
}

function generateRoundRobinFixtures(teamIds: string[]): FixtureMatch[] {
  const fixtures: FixtureMatch[] = [];
  let matchNumber = 1;

  // Each team plays every other team once
  for (let i = 0; i < teamIds.length; i++) {
    for (let j = i + 1; j < teamIds.length; j++) {
      fixtures.push({
        team_a_id: teamIds[i],
        team_b_id: teamIds[j],
        match_number: matchNumber++,
      });
    }
  }

  return fixtures;
}

function generateLeagueFixtures(teamIds: string[]): FixtureMatch[] {
  const fixtures: FixtureMatch[] = [];
  let matchNumber = 1;

  // Each team plays every other team twice (home and away)
  for (let round = 1; round <= 2; round++) {
    for (let i = 0; i < teamIds.length; i++) {
      for (let j = i + 1; j < teamIds.length; j++) {
        if (round === 1) {
          fixtures.push({
            team_a_id: teamIds[i],
            team_b_id: teamIds[j],
            round,
            match_number: matchNumber++,
          });
        } else {
          // Reverse for second round
          fixtures.push({
            team_a_id: teamIds[j],
            team_b_id: teamIds[i],
            round,
            match_number: matchNumber++,
          });
        }
      }
    }
  }

  return fixtures;
}

function generateKnockoutFixtures(teamIds: string[]): FixtureMatch[] {
  const fixtures: FixtureMatch[] = [];
  let matchNumber = 1;
  let currentRound = 1;
  let remainingTeams = [...teamIds];

  // Add byes if needed (power of 2)
  const nextPowerOf2 = Math.pow(2, Math.ceil(Math.log2(teamIds.length)));
  const byes = nextPowerOf2 - teamIds.length;

  while (remainingTeams.length > 1) {
    const roundFixtures: FixtureMatch[] = [];
    
    // First round with byes
    if (currentRound === 1 && byes > 0) {
      // Teams with byes advance automatically
      const teamsWithByes = remainingTeams.slice(0, byes);
      const teamsToPlay = remainingTeams.slice(byes);
      
      // Create matches for remaining teams
      for (let i = 0; i < teamsToPlay.length; i += 2) {
        if (i + 1 < teamsToPlay.length) {
          roundFixtures.push({
            team_a_id: teamsToPlay[i],
            team_b_id: teamsToPlay[i + 1],
            round: currentRound,
            match_number: matchNumber++,
          });
        }
      }
      
      remainingTeams = [...teamsWithByes, ...teamsToPlay.filter((_, i) => i % 2 === 0)];
    } else {
      // Regular knockout rounds
      for (let i = 0; i < remainingTeams.length; i += 2) {
        if (i + 1 < remainingTeams.length) {
          roundFixtures.push({
            team_a_id: remainingTeams[i],
            team_b_id: remainingTeams[i + 1],
            round: currentRound,
            match_number: matchNumber++,
          });
        }
      }
      
      remainingTeams = remainingTeams.filter((_, i) => i % 2 === 0);
    }

    fixtures.push(...roundFixtures);
    currentRound++;
  }

  return fixtures;
}

function generateGroupKnockoutFixtures(teamIds: string[]): FixtureMatch[] {
  const fixtures: FixtureMatch[] = [];
  let matchNumber = 1;

  // Divide teams into groups of 4 (or adjust based on team count)
  const groupSize = Math.min(4, Math.ceil(teamIds.length / 2));
  const groups: string[][] = [];
  
  for (let i = 0; i < teamIds.length; i += groupSize) {
    groups.push(teamIds.slice(i, i + groupSize));
  }

  // Group stage - round robin within each group
  groups.forEach((group, groupIndex) => {
    const groupName = String.fromCharCode(65 + groupIndex); // A, B, C...
    
    for (let i = 0; i < group.length; i++) {
      for (let j = i + 1; j < group.length; j++) {
        fixtures.push({
          team_a_id: group[i],
          team_b_id: group[j],
          group: groupName,
          match_number: matchNumber++,
        });
      }
    }
  });

  // Note: Knockout stage matches will be created dynamically after group stage completion
  // This is because we need actual group winners/runners-up, not placeholders

  return fixtures;
}

export function getRoundName(round: number, totalRounds: number): string {
  if (totalRounds === 1) return 'Final';
  if (round === totalRounds) return 'Final';
  if (round === totalRounds - 1) return 'Semi-Final';
  if (round === totalRounds - 2) return 'Quarter-Final';
  return `Round ${round}`;
}