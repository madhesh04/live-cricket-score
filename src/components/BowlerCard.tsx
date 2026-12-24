import type { BowlerStats } from '@/types/cricket';

interface BowlerCardProps {
  bowlers: BowlerStats[];
  currentBowler?: string | null;
  variant?: 'default' | 'tv';
}

export function BowlerCard({ bowlers, currentBowler, variant = 'default' }: BowlerCardProps) {
  const isTv = variant === 'tv';
  
  // Show current bowler and maybe the previous one
  const currentBowlerStats = bowlers.find(b => b.player_id === currentBowler);
  const displayBowlers = currentBowlerStats ? [currentBowlerStats] : bowlers.slice(0, 1);

  return (
    <div className={isTv ? 'score-card-tv' : 'score-card'}>
      <h3 className={`font-display font-semibold mb-2 ${isTv ? 'text-2xl' : 'text-lg'}`}>
        Bowling
      </h3>

      {displayBowlers.length === 0 ? (
        <p className="text-muted-foreground">No bowler selected</p>
      ) : (
        <div className="space-y-3">
          {displayBowlers.map((bowler) => (
            <div
              key={bowler.player_id}
              className="flex items-center justify-between p-2.5 rounded-md bg-muted"
            >
              <div className={`font-medium ${isTv ? 'text-xl' : 'text-base'}`}>
                {bowler.player_name}
              </div>

              <div className="flex shrink-0 items-center gap-4">
                <div className="text-center">
                  <div className={`font-display font-bold ${isTv ? 'text-2xl' : 'text-lg'}`}>
                    {bowler.wickets}-{bowler.runs_conceded}
                  </div>
                  <div className={`text-muted-foreground ${isTv ? 'text-sm' : 'text-xs'}`}>
                    {bowler.overs}.{bowler.balls % 6} overs
                  </div>
                </div>

                <div className="text-center">
                  <div className={`font-display font-semibold ${isTv ? 'text-lg' : 'text-sm'}`}>
                    {bowler.economy.toFixed(2)}
                  </div>
                  <div className={`text-muted-foreground ${isTv ? 'text-xs' : 'text-[10px]'}`}>Econ</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
