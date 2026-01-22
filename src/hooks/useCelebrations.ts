import { useEffect, useRef, useState, useCallback } from 'react';
import type { BallEvent, BatsmanStats } from '@/types/cricket';
import { playSound } from '@/lib/sounds';

export type CelebrationType = 'four' | 'six' | 'fifty' | 'century' | 'wicket' | null;

interface CelebrationEvent {
  type: CelebrationType;
  playerName?: string;
  timestamp: number;
}

interface UseCelebrationsProps {
  ballEvents: BallEvent[];
  batsmen: BatsmanStats[];
  currentInnings: number;
  enabled?: boolean;
}

export function useCelebrations({
  ballEvents,
  batsmen,
  currentInnings,
  enabled = true,
}: UseCelebrationsProps) {
  const [currentCelebration, setCurrentCelebration] = useState<CelebrationEvent | null>(null);
  const lastProcessedBallId = useRef<string | null>(null);
  const previousBatsmenScores = useRef<Map<string, number>>(new Map());

  const triggerCelebration = useCallback((type: CelebrationType, playerName?: string) => {
    if (!enabled || !type) return;

    playSound(type);
    setCurrentCelebration({
      type,
      playerName,
      timestamp: Date.now(),
    });

    // Auto-dismiss after animation duration
    const duration = type === 'century' ? 5000 : type === 'fifty' ? 4000 : 3000;
    setTimeout(() => {
      setCurrentCelebration(null);
    }, duration);
  }, [enabled]);

  // Check for milestone celebrations (50s and 100s)
  useEffect(() => {
    if (!enabled) return;

    batsmen.forEach((batsman) => {
      const previousScore = previousBatsmenScores.current.get(batsman.player_id) || 0;
      const currentScore = batsman.runs;

      // Check for century
      if (previousScore < 100 && currentScore >= 100) {
        triggerCelebration('century', batsman.player_name);
      }
      // Check for fifty (but not if already at/past 100)
      else if (previousScore < 50 && currentScore >= 50 && currentScore < 100) {
        triggerCelebration('fifty', batsman.player_name);
      }

      previousBatsmenScores.current.set(batsman.player_id, currentScore);
    });
  }, [batsmen, enabled, triggerCelebration]);

  // Check for ball-by-ball celebrations (4s, 6s, wickets)
  useEffect(() => {
    if (!enabled || ballEvents.length === 0) return;

    // Get the most recent ball for current innings
    const currentInningsBalls = ballEvents.filter((b) => b.innings === currentInnings);
    if (currentInningsBalls.length === 0) return;

    const latestBall = currentInningsBalls[currentInningsBalls.length - 1];

    // Skip if we've already processed this ball
    if (lastProcessedBallId.current === latestBall.id) return;
    lastProcessedBallId.current = latestBall.id;

    // Check for wicket first (highest priority)
    if (latestBall.is_wicket) {
      triggerCelebration('wicket');
      return;
    }

    // Check for six
    if (latestBall.is_boundary_six) {
      triggerCelebration('six');
      return;
    }

    // Check for four
    if (latestBall.is_boundary_four) {
      triggerCelebration('four');
      return;
    }
  }, [ballEvents, currentInnings, enabled, triggerCelebration]);

  const dismissCelebration = useCallback(() => {
    setCurrentCelebration(null);
  }, []);

  return {
    currentCelebration,
    dismissCelebration,
    triggerCelebration,
  };
}
