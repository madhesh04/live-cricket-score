/**
 * Net Run Rate (NRR) Calculation Utilities
 * 
 * NRR = (Total runs scored / Total overs faced) - (Total runs conceded / Total overs bowled)
 * 
 * Important notes:
 * - If a team is all out, they are considered to have faced/bowled the full quota of overs
 * - Overs are converted to decimal format (e.g., 19.3 overs = 19.5 in decimal)
 */

/**
 * Converts overs from cricket format (e.g., 19.3) to decimal (e.g., 19.5)
 */
export function oversToDecimal(overs: number, balls: number): number {
  return overs + (balls / 6);
}

/**
 * Converts decimal overs back to cricket format string
 */
export function decimalToOversString(decimal: number): string {
  const fullOvers = Math.floor(decimal);
  const balls = Math.round((decimal - fullOvers) * 6);
  return `${fullOvers}.${balls}`;
}

/**
 * Calculates Net Run Rate for a single match innings
 */
export function calculateInningsRunRate(runs: number, legalBalls: number): number {
  const overs = legalBalls / 6;
  return overs > 0 ? runs / overs : 0;
}

/**
 * Calculates Net Run Rate from cumulative stats
 */
export function calculateNRR(
  runsScored: number,
  oversOrBallsFaced: number,
  runsConceded: number,
  oversOrBallsBowled: number,
  isBalls: boolean = true
): number {
  const oversFaced = isBalls ? oversOrBallsFaced / 6 : oversOrBallsFaced;
  const oversBowled = isBalls ? oversOrBallsBowled / 6 : oversOrBallsBowled;
  
  const scoringRate = oversFaced > 0 ? runsScored / oversFaced : 0;
  const concedingRate = oversBowled > 0 ? runsConceded / oversBowled : 0;
  
  return scoringRate - concedingRate;
}

/**
 * Formats NRR for display with proper sign
 */
export function formatNRR(nrr: number): string {
  const formatted = nrr.toFixed(3);
  return nrr >= 0 ? `+${formatted}` : formatted;
}

/**
 * Get color class for NRR display
 */
export function getNRRColorClass(nrr: number): string {
  if (nrr > 0) return 'text-green-500';
  if (nrr < 0) return 'text-red-500';
  return 'text-muted-foreground';
}
