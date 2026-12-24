import type { BatsmanStats } from '@/types/cricket';

interface BatsmenCardProps {
  batsmen: BatsmanStats[];
  currentStriker?: string | null;
  variant?: 'default' | 'tv';
}

export function BatsmenCard({ batsmen, currentStriker, variant = 'default' }: BatsmenCardProps) {
  const isTv = variant === 'tv';
  
  // Show current batsmen (not out)
  const activeBatsmen = batsmen.filter(b => !b.is_out).slice(0, 2);

  return (
    <div className={isTv ? 'score-card-tv' : 'score-card'}>
      <h3 className={`font-display font-semibold mb-2 ${isTv ? 'text-2xl' : 'text-lg'}`}>
        Batting
      </h3>

      {activeBatsmen.length === 0 ? (
        <p className="text-muted-foreground">No batsmen at crease</p>
      ) : (
        <div className="space-y-3">
          {activeBatsmen.map((batsman) => (
            <div
              key={batsman.player_id}
              className={`flex items-center justify-between p-2.5 rounded-md ${
                currentStriker === batsman.player_id 
                  ? 'bg-muted border border-primary' 
                  : 'bg-muted'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className={`font-medium ${isTv ? 'text-xl' : 'text-base'}`}>
                  {batsman.player_name}
                  {currentStriker === batsman.player_id && (
                    <span className="text-primary ml-2">*</span>
                  )}
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-4">
                <div className="text-center">
                  <div className={`font-display font-bold ${isTv ? 'text-3xl' : 'text-xl'}`}>
                    {batsman.runs}
                  </div>
                  <div className={`text-muted-foreground ${isTv ? 'text-sm' : 'text-xs'}`}>
                    {batsman.balls_faced} {batsman.balls_faced === 1 ? 'ball' : 'balls'}
                  </div>
                </div>

                <div className="flex gap-3">
                  <div className="text-center">
                    <div className={`font-display font-semibold text-boundary-four ${isTv ? 'text-lg' : 'text-sm'}`}>
                      {batsman.fours}
                    </div>
                    <div className={`text-muted-foreground ${isTv ? 'text-xs' : 'text-[10px]'}`}>4s</div>
                  </div>
                  <div className="text-center">
                    <div className={`font-display font-semibold text-boundary-six ${isTv ? 'text-lg' : 'text-sm'}`}>
                      {batsman.sixes}
                    </div>
                    <div className={`text-muted-foreground ${isTv ? 'text-xs' : 'text-[10px]'}`}>6s</div>
                  </div>
                  <div className="text-center">
                    <div className={`font-display font-semibold ${isTv ? 'text-lg' : 'text-sm'}`}>
                      {batsman.strike_rate.toFixed(1)}
                    </div>
                    <div className={`text-muted-foreground ${isTv ? 'text-xs' : 'text-[10px]'}`}>SR</div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
