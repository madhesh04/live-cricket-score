import { motion, AnimatePresence } from 'framer-motion';
import { Coffee, Clock } from 'lucide-react';
import { useEffect, useState } from 'react';

interface BreakOverlayProps {
  isActive: boolean;
  variant?: 'default' | 'tv';
}

export function BreakOverlay({ isActive, variant = 'default' }: BreakOverlayProps) {
  const [time, setTime] = useState(new Date());
  const isTv = variant === 'tv';

  useEffect(() => {
    if (!isActive) return;
    const interval = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(interval);
  }, [isActive]);

  return (
    <AnimatePresence>
      {isActive && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="fixed inset-0 z-40 bg-gradient-to-br from-background via-background to-primary/10 flex items-center justify-center"
        >
          {/* Animated Background Pattern */}
          <div className="absolute inset-0 overflow-hidden">
            <div className="absolute inset-0 opacity-5">
              {[...Array(20)].map((_, i) => (
                <motion.div
                  key={i}
                  className="absolute w-2 h-2 bg-primary rounded-full"
                  style={{
                    left: `${Math.random() * 100}%`,
                    top: `${Math.random() * 100}%`,
                  }}
                  animate={{
                    y: [0, -30, 0],
                    opacity: [0.3, 1, 0.3],
                  }}
                  transition={{
                    duration: 3 + Math.random() * 2,
                    repeat: Infinity,
                    delay: Math.random() * 2,
                  }}
                />
              ))}
            </div>
          </div>

          {/* Content */}
          <div className="relative z-10 text-center space-y-8">
            {/* Icon */}
            <motion.div
              animate={{ rotate: [0, 10, -10, 0] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="inline-block"
            >
              <div className={`${isTv ? 'w-32 h-32' : 'w-20 h-20'} mx-auto rounded-full bg-primary/20 flex items-center justify-center`}>
                <Coffee className={`${isTv ? 'w-16 h-16' : 'w-10 h-10'} text-primary`} />
              </div>
            </motion.div>

            {/* Title */}
            <motion.h1
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.2 }}
              className={`font-display font-bold gradient-text-primary ${isTv ? 'text-7xl' : 'text-4xl'}`}
            >
              BREAK TIME
            </motion.h1>

            {/* Subtitle */}
            <motion.p
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.3 }}
              className={`text-muted-foreground ${isTv ? 'text-3xl' : 'text-xl'}`}
            >
              Match will resume shortly
            </motion.p>

            {/* Clock */}
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.4 }}
              className="flex items-center justify-center gap-4"
            >
              <Clock className={`${isTv ? 'w-10 h-10' : 'w-6 h-6'} text-primary`} />
              <span className={`font-display font-bold ${isTv ? 'text-5xl' : 'text-3xl'}`}>
                {time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </span>
            </motion.div>

            {/* Animated Dots */}
            <div className="flex justify-center gap-3">
              {[0, 1, 2].map((i) => (
                <motion.div
                  key={i}
                  className={`${isTv ? 'w-4 h-4' : 'w-3 h-3'} rounded-full bg-primary`}
                  animate={{
                    scale: [1, 1.5, 1],
                    opacity: [0.5, 1, 0.5],
                  }}
                  transition={{
                    duration: 1.5,
                    repeat: Infinity,
                    delay: i * 0.3,
                  }}
                />
              ))}
            </div>
          </div>

          {/* Corner Decorations */}
          <div className="absolute top-8 left-8 opacity-20">
            <div className={`${isTv ? 'w-40 h-40' : 'w-24 h-24'} border-l-4 border-t-4 border-primary rounded-tl-3xl`} />
          </div>
          <div className="absolute bottom-8 right-8 opacity-20">
            <div className={`${isTv ? 'w-40 h-40' : 'w-24 h-24'} border-r-4 border-b-4 border-primary rounded-br-3xl`} />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
