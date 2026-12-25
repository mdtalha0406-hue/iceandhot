import React, { useEffect, useState } from 'react';

interface OpeningAnimationProps {
  onComplete: () => void;
}

export const OpeningAnimation: React.FC<OpeningAnimationProps> = ({ onComplete }) => {
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      onComplete();
      return;
    }

    const exitTimer = window.setTimeout(() => setExiting(true), 1850);
    const doneTimer = window.setTimeout(() => onComplete(), 2480);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        setExiting(true);
        window.setTimeout(() => onComplete(), 260);
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(doneTimer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onComplete]);

  const handleSkip = () => {
    if (exiting) return;
    setExiting(true);
    window.setTimeout(() => onComplete(), 380);
  };

  return (
    <div
      role="status"
      aria-label="Welcome to Ice and Hot"
      onClick={handleSkip}
      className={`fixed inset-0 z-50 cursor-pointer select-none overflow-hidden ${
        exiting ? 'pointer-events-none' : ''
      }`}
    >
      {/* Underlying sunny yellow edge strip that trails cleanly under the lifting nature-green curtain */}
      <div
        className={`absolute inset-0 bg-[#F4C430] transition-transform duration-700 ease-[cubic-bezier(0.76,0,0.24,1)] ${
          exiting ? '-translate-y-full delay-75' : 'translate-y-0'
        }`}
      />

      {/* Primary vibrant nature-green editorial curtain */}
      <div
        className={`relative h-full w-full bg-[#3A832D] text-white flex flex-col justify-between p-6 sm:p-10 md:p-14 ${
          exiting ? 'animate-intro-exit' : ''
        }`}
      >
        {/* Top quiet editorial bar */}
        <div className="flex items-center justify-between text-xs text-[#E4F4DC] animate-intro-meta">
          <span className="font-semibold tracking-wide">Nedungundram, Chennai</span>
          <span className="font-num font-medium">Open 10:30 AM – 9:00 PM</span>
        </div>

        {/* Center masked typographic centerpiece */}
        <div className="max-w-3xl mx-auto w-full flex flex-col items-start">
          <div className="overflow-hidden">
            <h1 className="header-brand-font text-[clamp(3.25rem,10vw,7.25rem)] font-semibold leading-[0.95] tracking-tight text-white animate-intro-word">
              Ice &amp; Hot
            </h1>
          </div>

          <div className="w-full h-[3px] bg-white/25 mt-6 mb-5 overflow-hidden rounded-full">
            <div className="h-full w-full bg-gradient-to-r from-[#F4C430] via-[#FFD770] to-[#C45C3E] animate-intro-rule" />
          </div>

          <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-2 animate-intro-meta">
            <p className="text-sm sm:text-base font-semibold text-[#FFE58F]">
              Fresh juices and healthy snacks
            </p>
            <p className="text-xs font-medium text-[#E4F4DC] tracking-wide">
              Prepared fresh to order
            </p>
          </div>
        </div>

        {/* Bottom minimal hairline progress & skip control */}
        <div className="flex items-end justify-between gap-6">
          <div className="w-40 sm:w-56 h-[3px] bg-white/25 rounded-full overflow-hidden">
            <div className="h-full w-full bg-[#F4C430] animate-intro-progress" />
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleSkip();
            }}
            className="text-xs font-semibold text-white hover:text-[#FFE58F] transition-colors tracking-wide cursor-pointer whitespace-nowrap"
          >
            Skip intro
          </button>
        </div>
      </div>
    </div>
  );
};
