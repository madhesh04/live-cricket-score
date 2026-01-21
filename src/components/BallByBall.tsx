import type { BallEvent } from '@/types/cricket';
import { cn } from '@/lib/utils';

interface BallByBallProps {
  balls: BallEvent[];
  variant?: 'default' | 'tv';
}

function getBallDisplay(ball: BallEvent): { text: string; className: string } {
  if (ball.is_wicket) {
    return { text: 'W', className: 'bg-wicket text-wicket-foreground' };
  }
  if (ball.extras_type === 'wide') {
    return { text: `${ball.extras_runs}Wd`, className: 'bg-amber-600 text-white' };
  }
  if (ball.extras_type === 'no_ball') {
    return { text: `${ball.runs + ball.extras_runs}Nb`, className: 'bg-amber-600 text-white' };
  }
  if (ball.extras_type === 'bye') {
    return { text: `${ball.extras_runs}B`, className: 'bg-muted text-muted-foreground' };
  }
  if (ball.extras_type === 'leg_bye') {
    return { text: `${ball.extras_runs}Lb`, className: 'bg-muted text-muted-foreground' };
  }
  if (ball.is_boundary_six) {
    return { text: '6', className: 'bg-boundary-six text-white' };
  }
  if (ball.is_boundary_four) {
    return { text: '4', className: 'bg-boundary-four text-white' };
  }
  if (ball.runs === 0) {
    return { text: '•', className: 'bg-muted text-muted-foreground' };
  }
  return { text: String(ball.runs), className: 'bg-primary text-primary-foreground' };
}

export function BallByBall({ balls, variant = 'default' }: BallByBallProps) {
  const isTv = variant === 'tv';

  // Group balls by over
  const overGroups: { over: number; balls: BallEvent[] }[] = [];
  let currentOver = -1;
  let currentBalls: BallEvent[] = [];

  balls.forEach((ball) => {
    if (ball.over_number !== currentOver) {
      if (currentBalls.length > 0) {
        overGroups.push({ over: currentOver, balls: currentBalls });
      }
      currentOver = ball.over_number;
      currentBalls = [];
    }
    currentBalls.push(ball);
  });
  if (currentBalls.length > 0) {
    overGroups.push({ over: currentOver, balls: currentBalls });
  }

  // Show last 2 overs
  const recentOvers = overGroups.slice(-2);

  return (
    <div className={isTv ? 'score-card-tv' : 'score-card'}>
      <h3 className={`font-display font-semibold mb-4 ${isTv ? 'text-2xl' : 'text-lg'}`}>
        Ball by Ball
      </h3>

      {recentOvers.length === 0 ? (
        <p className="text-muted-foreground">No balls bowled yet</p>
      ) : (
        <div className="space-y-4">
          {recentOvers.map(({ over, balls: overBalls }) => (
            <div key={over} className="space-y-2">
              <div className={`text-muted-foreground ${isTv ? 'text-lg' : 'text-sm'}`}>
                Over {over + 1}
              </div>
              <div className="flex gap-2 flex-wrap">
                {overBalls.map((ball) => {
                  const { text, className } = getBallDisplay(ball);
                  return (
                    <div
                      key={ball.id}
                      className={cn(
                        'flex items-center justify-center rounded-full font-display font-bold',
                        className,
                        isTv ? 'w-14 h-14 text-xl' : 'w-10 h-10 text-sm'
                      )}
                    >
                      {text}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
