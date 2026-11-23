import React, { useEffect, useState } from 'react';
import { useReducedMotion } from './hooks/useReducedMotion';
import { ScrollProgress } from './components/ScrollProgress';
import { Hero } from './scenes/Hero';
import { ScenePaste } from './scenes/ScenePaste';
import { SceneRedact } from './scenes/SceneRedact';
import { SceneApprove } from './scenes/SceneApprove';
import { SceneCheck } from './scenes/SceneCheck';
import { SceneSpeak } from './scenes/SceneSpeak';
import { SceneOffline } from './scenes/SceneOffline';
import { SceneHybrid } from './scenes/SceneHybrid';
import { Trust } from './scenes/Trust';
import { FinalCta } from './scenes/FinalCta';

interface LandingPageProps {
  onNavigate: (path: string) => void;
}

export default function LandingPage({ onNavigate }: LandingPageProps) {
  const reducedMotion = useReducedMotion();
  const [recordingMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('demo') === '1';
  });

  // Apply cursor-hide class in ?demo=1 recording mode
  useEffect(() => {
    if (!recordingMode) return;
    document.body.classList.add('pl-recording-mode');
    return () => {
      document.body.classList.remove('pl-recording-mode');
    };
  }, [recordingMode]);

  const goToLeaseCheck = () => onNavigate('/lease-check');
  const goToFirewall = () => onNavigate('/privacy-firewall');

  const handleWatchItWork = () => {
    const firstScene = document.getElementById('scene-paste');
    firstScene?.scrollIntoView({
      behavior: reducedMotion ? 'auto' : 'smooth',
      block: 'start',
    });
  };

  return (
    <div
      className={
        recordingMode
          ? 'mx-auto max-w-[1440px] bg-white'
          : 'bg-white'
      }
    >
      {/* Fixed 3px pink scroll progress bar */}
      <ScrollProgress reducedMotion={reducedMotion} />

      {/* HERO + AUTOPLAY 5-STEP REEL + LEMONADE ILLUSTRATED NEIGHBORHOOD STRIP */}
      <Hero
        reducedMotion={reducedMotion}
        recordingMode={recordingMode}
        onGoToLeaseCheck={goToLeaseCheck}
        onWatchItWork={handleWatchItWork}
      />

      {/* SCENE 1: PASTE */}
      <ScenePaste reducedMotion={reducedMotion} cinemaProgress={null} />

      {/* SCENE 2: REDACT ON YOUR DEVICE */}
      <SceneRedact reducedMotion={reducedMotion} cinemaProgress={null} />

      {/* SCENE 3: APPROVE BEFORE ANYTHING IS SENT */}
      <SceneApprove reducedMotion={reducedMotion} cinemaProgress={null} />

      {/* SCENE 4: THINGS TO CHECK */}
      <SceneCheck reducedMotion={reducedMotion} cinemaProgress={null} />

      {/* SCENE 5: IN YOUR LANGUAGE, OUT LOUD */}
      <SceneSpeak
        reducedMotion={reducedMotion}
        cinemaProgress={null}
        onGoToLeaseCheck={goToLeaseCheck}
      />

      {/* SCENE 6: IT STILL WORKS OFFLINE */}
      <SceneOffline reducedMotion={reducedMotion} cinemaProgress={null} />

      {/* SCENE 7: HYBRID, IN ONE PICTURE */}
      <SceneHybrid reducedMotion={reducedMotion} cinemaProgress={null} />

      {/* TRUST SECTION */}
      <Trust onNavigate={onNavigate} />

      {/* FINAL CTA */}
      <FinalCta
        onGoToLeaseCheck={goToLeaseCheck}
        onGoToFirewall={goToFirewall}
      />
    </div>
  );
}
