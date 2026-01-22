import { motion, AnimatePresence } from 'framer-motion';
import { Coffee, Clock, Timer, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useState, useMemo, useRef } from 'react';
import sponsorLogo from '@/assets/sponsor-logo.png';
import adBanner from '@/assets/ad-banner.png';

// Audio file path - will be loaded dynamically if available
const BREAK_AMBIENT_MUSIC_URL = '/break-ambient.mp3';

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
  const [isMuted, setIsMuted] = useState(false);
  const [hasAudio, setHasAudio] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const isTv = variant === 'tv';

  // Handle ambient music playback
  useEffect(() => {
    if (isActive) {
      // Create and play audio from public folder
      const audio = new Audio(BREAK_AMBIENT_MUSIC_URL);
      audio.loop = true;
      audio.volume = 0.3;
      
      // Check if audio file exists
      audio.addEventListener('canplaythrough', () => {
        setHasAudio(true);
        audioRef.current = audio;
        audio.play().catch((err) => {
          console.warn('Audio autoplay blocked:', err);
        });
      });
      
      audio.addEventListener('error', () => {
        setHasAudio(false);
        console.warn('Break ambient music not found at', BREAK_AMBIENT_MUSIC_URL);
      });
      
      audio.load();
      
      return () => {
        audio.pause();
        audio.currentTime = 0;
        audioRef.current = null;
      };
    } else {
      setHasAudio(false);
    }
  }, [isActive]);

  // Handle mute toggle
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.muted = isMuted;
    }
  }, [isMuted]);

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

              {/* Current Time & Mute Toggle */}
              <div className="flex items-center justify-center gap-4 text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Clock className={`${isTv ? 'w-6 h-6' : 'w-4 h-4'}`} />
                  <span className={`font-display ${isTv ? 'text-2xl' : 'text-lg'}`}>
                    {now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                
                {/* Mute/Unmute Button - Only show if audio is available */}
                {hasAudio && (
                  <button
                    onClick={() => setIsMuted(!isMuted)}
                    className={`${isTv ? 'p-3' : 'p-2'} rounded-full bg-muted/50 hover:bg-muted transition-colors`}
                    aria-label={isMuted ? 'Unmute' : 'Mute'}
                  >
                    {isMuted ? (
                      <VolumeX className={`${isTv ? 'w-6 h-6' : 'w-4 h-4'}`} />
                    ) : (
                      <Volume2 className={`${isTv ? 'w-6 h-6' : 'w-4 h-4'}`} />
                    )}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Sponsor Section */}
          <motion.div
            initial={{ y: 50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.5 }}
            className={`${isTv ? 'pb-8 px-8' : 'pb-4 px-4'}`}
          >
            <div className={`mx-auto ${isTv ? 'max-w-5xl' : 'max-w-3xl'} flex flex-col items-center gap-6`}>
              {/* Sponsor Logo - Clean Display */}
              <div className="flex flex-col items-center gap-3">
                <p className={`text-muted-foreground/60 uppercase tracking-widest ${isTv ? 'text-lg' : 'text-xs'}`}>
                  Sponsored By
                </p>
                <motion.img
                  src={sponsorLogo}
                  alt="Sponsor Logo"
                  className={`${isTv ? 'h-24 w-48' : 'h-16 w-32'} object-contain`}
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.6 }}
                />
              </div>

              {/* Ad Banner - Full Width */}
              <motion.div 
                className={`w-full ${isTv ? 'max-w-4xl' : 'max-w-2xl'} relative`}
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.7 }}
              >
                {/* Glow Effect Behind Banner */}
                <div className="absolute inset-0 bg-primary/10 blur-xl rounded-2xl" />
                
                {/* Banner Container */}
                <div className="relative rounded-xl overflow-hidden border border-primary/20 shadow-lg shadow-primary/10">
                  <img
                    src={adBanner}
                    alt="Advertisement"
                    className={`w-full ${isTv ? 'h-40' : 'h-24'} object-cover`}
                  />
                </div>
              </motion.div>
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
