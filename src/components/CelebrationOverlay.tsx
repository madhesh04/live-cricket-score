import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { CelebrationType } from '@/hooks/useCelebrations';

interface CelebrationOverlayProps {
  type: CelebrationType;
  playerName?: string;
  onDismiss?: () => void;
}

const celebrationConfig = {
  four: {
    title: 'FOUR!',
    subtitle: 'Boundary!',
    emoji: '4️⃣',
    gradient: 'from-boundary-four/80 to-blue-600/80',
    textColor: 'text-white',
    particles: ['🏏', '💥', '⚡'],
  },
  six: {
    title: 'SIX!',
    subtitle: 'Maximum!',
    emoji: '6️⃣',
    gradient: 'from-boundary-six/80 to-purple-600/80',
    textColor: 'text-white',
    particles: ['🔥', '💫', '🚀', '⭐'],
  },
  fifty: {
    title: 'FIFTY!',
    subtitle: 'Half Century!',
    emoji: '🏅',
    gradient: 'from-accent/80 to-yellow-500/80',
    textColor: 'text-accent-foreground',
    particles: ['🎉', '👏', '🙌', '🏆'],
  },
  century: {
    title: 'CENTURY!',
    subtitle: 'Magnificent!',
    emoji: '💯',
    gradient: 'from-primary/80 to-emerald-500/80',
    textColor: 'text-white',
    particles: ['🎊', '🥇', '🏆', '👑', '🌟'],
  },
  wicket: {
    title: 'WICKET!',
    subtitle: 'OUT!',
    emoji: '🎯',
    gradient: 'from-wicket/80 to-red-700/80',
    textColor: 'text-white',
    particles: ['💥', '🔴', '⚡'],
  },
};

interface Particle {
  id: number;
  emoji: string;
  x: number;
  delay: number;
}

export function CelebrationOverlay({ type, playerName, onDismiss }: CelebrationOverlayProps) {
  const [particles, setParticles] = useState<Particle[]>([]);

  const config = type ? celebrationConfig[type] : null;

  useEffect(() => {
    if (!config) return;

    // Generate random particles
    const newParticles: Particle[] = [];
    const particleCount = type === 'century' ? 20 : type === 'fifty' ? 15 : 10;

    for (let i = 0; i < particleCount; i++) {
      newParticles.push({
        id: i,
        emoji: config.particles[Math.floor(Math.random() * config.particles.length)],
        x: Math.random() * 100,
        delay: Math.random() * 0.5,
      });
    }
    setParticles(newParticles);
  }, [type, config]);

  if (!type || !config) return null;

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none overflow-hidden"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.3 }}
      >
        {/* Background overlay */}
        <motion.div
          className={`absolute inset-0 bg-gradient-to-br ${config.gradient}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.85 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        />

        {/* Particles */}
        {particles.map((particle) => (
          <motion.div
            key={particle.id}
            className="absolute text-4xl md:text-6xl"
            initial={{
              x: `${particle.x}vw`,
              y: '110vh',
              opacity: 1,
              scale: 0.5,
            }}
            animate={{
              y: '-10vh',
              opacity: [1, 1, 0],
              scale: [0.5, 1.5, 1],
              rotate: [0, 360],
            }}
            transition={{
              duration: 2.5,
              delay: particle.delay,
              ease: 'easeOut',
            }}
          >
            {particle.emoji}
          </motion.div>
        ))}

        {/* Main content */}
        <motion.div
          className="relative flex flex-col items-center text-center z-10"
          initial={{ scale: 0, rotate: -10 }}
          animate={{ scale: 1, rotate: 0 }}
          exit={{ scale: 0, rotate: 10 }}
          transition={{
            type: 'spring',
            stiffness: 200,
            damping: 15,
          }}
        >
          {/* Emoji */}
          <motion.div
            className="text-7xl md:text-9xl mb-4"
            animate={{
              scale: [1, 1.2, 1],
              rotate: [0, -5, 5, 0],
            }}
            transition={{
              duration: 0.5,
              repeat: 3,
              repeatType: 'reverse',
            }}
          >
            {config.emoji}
          </motion.div>

          {/* Title */}
          <motion.h1
            className={`font-display text-6xl md:text-9xl font-black ${config.textColor} drop-shadow-2xl`}
            initial={{ y: 50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.1, duration: 0.3 }}
            style={{
              textShadow: '0 0 40px rgba(0,0,0,0.5), 0 0 80px rgba(255,255,255,0.3)',
            }}
          >
            {config.title}
          </motion.h1>

          {/* Subtitle */}
          <motion.p
            className={`font-display text-2xl md:text-4xl ${config.textColor} opacity-90 mt-2`}
            initial={{ y: 30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.2, duration: 0.3 }}
          >
            {config.subtitle}
          </motion.p>

          {/* Player name for milestones */}
          {playerName && (type === 'fifty' || type === 'century') && (
            <motion.p
              className={`font-display text-3xl md:text-5xl ${config.textColor} mt-4 font-bold`}
              initial={{ y: 30, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.3, duration: 0.3 }}
            >
              {playerName}
            </motion.p>
          )}

          {/* Pulsing ring effect */}
          <motion.div
            className="absolute inset-0 rounded-full border-4 border-white/30"
            initial={{ scale: 0.8, opacity: 1 }}
            animate={{
              scale: [1, 2, 3],
              opacity: [0.5, 0.2, 0],
            }}
            transition={{
              duration: 1.5,
              repeat: Infinity,
              ease: 'easeOut',
            }}
            style={{
              width: '300px',
              height: '300px',
              left: '50%',
              top: '50%',
              transform: 'translate(-50%, -50%)',
            }}
          />
        </motion.div>

        {/* Corner decorations */}
        <motion.div
          className="absolute top-8 left-8 text-6xl md:text-8xl"
          initial={{ opacity: 0, x: -50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.3 }}
        >
          {config.emoji}
        </motion.div>
        <motion.div
          className="absolute top-8 right-8 text-6xl md:text-8xl"
          initial={{ opacity: 0, x: 50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.3 }}
        >
          {config.emoji}
        </motion.div>
        <motion.div
          className="absolute bottom-8 left-8 text-6xl md:text-8xl"
          initial={{ opacity: 0, x: -50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.4 }}
        >
          {config.emoji}
        </motion.div>
        <motion.div
          className="absolute bottom-8 right-8 text-6xl md:text-8xl"
          initial={{ opacity: 0, x: 50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.4 }}
        >
          {config.emoji}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
