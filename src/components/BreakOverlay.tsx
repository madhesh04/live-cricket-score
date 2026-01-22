import { motion, AnimatePresence } from 'framer-motion';
import { Coffee, Clock, Timer } from 'lucide-react';
import { useEffect, useState, useMemo } from 'react';

interface BreakOverlayProps {
  isActive: boolean;
  durationSeconds?: number;
  startedAt?: string;
  variant?: 'default' | 'tv';
}

export function BreakOverlay({ 
  isActive, 
  durationSeconds = 300, 
  startedAt,
  variant = 'default' 
}: BreakOverlayProps) {
  const [now, setNow] = useState(new Date());
  const isTv = variant === 'tv';

  useEffect(() => {
    if (!isActive) return;
    const interval = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(interval);
  }, [isActive]);

  // Calculate remaining time
  const { remainingSeconds, isExpired } = useMemo(() => {
    if (!startedAt) {
      return { remainingSeconds: durationSeconds, isExpired: false };
    }
    
    const startTime = new Date(startedAt).getTime();
    const elapsed = Math.floor((now.getTime() - startTime) / 1000);
    const remaining = Math.max(0, durationSeconds - elapsed);
    
    return { 
      remainingSeconds: remaining, 
      isExpired: remaining <= 0 
    };
  }, [startedAt, durationSeconds, now]);

  // Format time display
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Calculate progress percentage
  const progressPercent = ((durationSeconds - remainingSeconds) / durationSeconds) * 100;

  return (
    <AnimatePresence>
      {isActive && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-40 bg-gradient-to-br from-background via-background to-primary/10 flex flex-col"
        >
          {/* Top Section - Break Info */}
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center space-y-6">
              {/* Icon */}
              <motion.div
                animate={{ rotate: [0, 10, -10, 0] }}
                transition={{ duration: 2, repeat: Infinity }}
                className="inline-block"
              >
                <div className={`${isTv ? 'w-24 h-24' : 'w-16 h-16'} mx-auto rounded-full bg-primary/20 flex items-center justify-center`}>
                  <Coffee className={`${isTv ? 'w-12 h-12' : 'w-8 h-8'} text-primary`} />
                </div>
              </motion.div>

              {/* Title */}
              <motion.h1
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.2 }}
                className={`font-display font-bold gradient-text-primary ${isTv ? 'text-6xl' : 'text-3xl'}`}
              >
                BREAK TIME
              </motion.h1>

              {/* Countdown Timer */}
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.3 }}
                className="space-y-4"
              >
                <div className="flex items-center justify-center gap-3">
                  <Timer className={`${isTv ? 'w-8 h-8' : 'w-5 h-5'} text-primary`} />
                  <span className={`font-display font-bold ${isTv ? 'text-7xl' : 'text-4xl'} ${isExpired ? 'text-destructive animate-pulse' : ''}`}>
                    {formatTime(remainingSeconds)}
                  </span>
                </div>

                {/* Progress Bar */}
                <div className={`mx-auto ${isTv ? 'w-96 h-3' : 'w-64 h-2'} bg-muted rounded-full overflow-hidden`}>
                  <motion.div
                    className="h-full bg-gradient-to-r from-primary to-primary/60 rounded-full"
                    initial={{ width: 0 }}
                    animate={{ width: `${progressPercent}%` }}
                    transition={{ duration: 0.5 }}
                  />
                </div>

                {isExpired && (
                  <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className={`text-destructive font-medium ${isTv ? 'text-2xl' : 'text-lg'}`}
                  >
                    Break time ended - Resuming soon
                  </motion.p>
                )}
              </motion.div>

              {/* Current Time */}
              <div className="flex items-center justify-center gap-2 text-muted-foreground">
                <Clock className={`${isTv ? 'w-6 h-6' : 'w-4 h-4'}`} />
                <span className={`font-display ${isTv ? 'text-2xl' : 'text-lg'}`}>
                  {now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            </div>
          </div>

          {/* Sponsor Section */}
          <motion.div
            initial={{ y: 50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.5 }}
            className={`${isTv ? 'p-8' : 'p-4'}`}
          >
            <div className={`mx-auto ${isTv ? 'max-w-4xl' : 'max-w-2xl'}`}>
              <p className={`text-center text-muted-foreground mb-4 ${isTv ? 'text-xl' : 'text-sm'}`}>
                Sponsored By
              </p>
              
              {/* Sponsor Placeholder Card */}
              <div className={`
                relative overflow-hidden rounded-2xl 
                bg-gradient-to-br from-card via-card to-muted/50 
                border border-border/50
                ${isTv ? 'p-12' : 'p-8'}
              `}>
                {/* Decorative Background Pattern */}
                <div className="absolute inset-0 opacity-5">
                  <div className="absolute inset-0" style={{
                    backgroundImage: `radial-gradient(circle at 20% 50%, hsl(var(--primary)) 0%, transparent 50%), 
                                      radial-gradient(circle at 80% 50%, hsl(var(--primary)) 0%, transparent 50%)`
                  }} />
                </div>

                <div className="relative z-10 flex flex-col items-center justify-center space-y-4">
                  {/* Placeholder Logo */}
                  <div className={`
                    ${isTv ? 'w-48 h-24' : 'w-32 h-16'} 
                    rounded-xl bg-muted/50 border-2 border-dashed border-muted-foreground/30
                    flex items-center justify-center
                  `}>
                    <span className={`font-display font-bold text-muted-foreground ${isTv ? 'text-3xl' : 'text-xl'}`}>
                      SPONSOR LOGO
                    </span>
                  </div>

                  {/* Placeholder Tagline */}
                  <p className={`text-muted-foreground ${isTv ? 'text-2xl' : 'text-base'}`}>
                    Your Brand Tagline Here
                  </p>

                  {/* Animated Border Effect */}
                  <div className="absolute inset-0 rounded-2xl">
                    <motion.div
                      className="absolute inset-0 rounded-2xl border-2 border-primary/20"
                      animate={{
                        boxShadow: [
                          '0 0 0 0 hsl(var(--primary) / 0)',
                          '0 0 20px 2px hsl(var(--primary) / 0.3)',
                          '0 0 0 0 hsl(var(--primary) / 0)',
                        ],
                      }}
                      transition={{
                        duration: 2,
                        repeat: Infinity,
                      }}
                    />
                  </div>
                </div>

                {/* Ad Banner Placeholder */}
                <div className={`
                  mt-6 mx-auto
                  ${isTv ? 'max-w-3xl h-32' : 'max-w-xl h-20'}
                  rounded-lg bg-gradient-to-r from-muted via-muted/80 to-muted
                  border border-dashed border-muted-foreground/20
                  flex items-center justify-center
                `}>
                  <div className="text-center">
                    <p className={`text-muted-foreground/60 ${isTv ? 'text-xl' : 'text-sm'}`}>
                      Advertisement Space
                    </p>
                    <p className={`text-muted-foreground/40 ${isTv ? 'text-lg' : 'text-xs'}`}>
                      728 × 90 Banner
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Corner Decorations */}
          <div className="absolute top-6 left-6 opacity-20">
            <div className={`${isTv ? 'w-32 h-32' : 'w-20 h-20'} border-l-4 border-t-4 border-primary rounded-tl-3xl`} />
          </div>
          <div className="absolute top-6 right-6 opacity-20">
            <div className={`${isTv ? 'w-32 h-32' : 'w-20 h-20'} border-r-4 border-t-4 border-primary rounded-tr-3xl`} />
          </div>
          <div className="absolute bottom-6 left-6 opacity-20">
            <div className={`${isTv ? 'w-32 h-32' : 'w-20 h-20'} border-l-4 border-b-4 border-primary rounded-bl-3xl`} />
          </div>
          <div className="absolute bottom-6 right-6 opacity-20">
            <div className={`${isTv ? 'w-32 h-32' : 'w-20 h-20'} border-r-4 border-b-4 border-primary rounded-br-3xl`} />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
