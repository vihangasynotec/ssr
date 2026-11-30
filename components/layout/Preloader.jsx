'use client';

import { useState, useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import Image from 'next/image';

export default function Preloader() {
  const pathname = usePathname();
  const isFirstMount = useRef(true);

  const [progress, setProgress] = useState(0);
  const [speed, setSpeed] = useState(0);
  const [rpm, setRpm] = useState(1200);
  const [isLoading, setIsLoading] = useState(true);
  const [isFadingOut, setIsFadingOut] = useState(false);

  useEffect(() => {
    const isInitial = isFirstMount.current;
    isFirstMount.current = false;

    // Reset state for every page load / route navigation
    setIsLoading(true);
    setIsFadingOut(false);
    setProgress(0);
    setSpeed(0);
    setRpm(1200);
    document.body.style.overflow = 'hidden';

    const duration = isInitial ? 1350 : 720; // Snappier on route transitions, full launch on initial boot
    const startTime = performance.now();
    let rafId;
    let fadeTimeout;
    let closeTimeout;

    const animate = (now) => {
      const elapsed = now - startTime;
      const rawT = Math.min(elapsed / duration, 1);
      // Aggressive superbike acceleration curve (ease-out-cubic blended with launch)
      const eased = 1 - Math.pow(1 - rawT, 2.4);
      const pct = Math.min(100, Math.round(eased * 100));

      setProgress(pct);
      setSpeed(Math.round(eased * 299));

      // Realistic multi-gear RPM sawtooth curve as bike shifts 1 -> 6
      let currentRpm = 1400;
      if (pct < 15) {
        currentRpm = 1400 + (pct / 15) * 6500;
      } else if (pct < 35) {
        currentRpm = 7200 + ((pct - 15) / 20) * 7800;
      } else if (pct < 55) {
        currentRpm = 9500 + ((pct - 35) / 20) * 6000;
      } else if (pct < 74) {
        currentRpm = 10500 + ((pct - 55) / 19) * 5300;
      } else if (pct < 90) {
        currentRpm = 11500 + ((pct - 74) / 16) * 4600;
      } else {
        currentRpm = 12800 + ((pct - 90) / 10) * 3700;
      }
      setRpm(Math.round(currentRpm));

      if (rawT < 1) {
        rafId = requestAnimationFrame(animate);
      } else {
        setProgress(100);
        setSpeed(299);
        setRpm(16500);

        fadeTimeout = setTimeout(() => {
          setIsFadingOut(true);
          closeTimeout = setTimeout(() => {
            setIsLoading(false);
            document.body.style.overflow = 'unset';
            if (typeof window !== 'undefined') {
              window.dispatchEvent(new CustomEvent('ssr_preloader_finished'));
            }
          }, 380);
        }, 200);
      }
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(fadeTimeout);
      clearTimeout(closeTimeout);
      document.body.style.overflow = 'unset';
    };
  }, [pathname]);

  if (!isLoading) return null;

  // Gear Calculation (N, 1, 2, 3, 4, 5, 6)
  let gear = 'N';
  let isNeutral = true;
  if (progress > 10 && progress <= 30) {
    gear = '1';
    isNeutral = false;
  } else if (progress > 30 && progress <= 50) {
    gear = '2';
    isNeutral = false;
  } else if (progress > 50 && progress <= 68) {
    gear = '3';
    isNeutral = false;
  } else if (progress > 68 && progress <= 84) {
    gear = '4';
    isNeutral = false;
  } else if (progress > 84 && progress <= 95) {
    gear = '5';
    isNeutral = false;
  } else if (progress > 95) {
    gear = '6';
    isNeutral = false;
  }

  // Gauge Geometry (270-degree sweep: -135deg to +135deg)
  const cx = 150;
  const cy = 150;
  const speedRadius = 104;
  const speedCircumference = 2 * Math.PI * speedRadius;
  const speedArcLength = speedCircumference * (270 / 360);
  const speedStrokeOffset = speedArcLength - (speedArcLength * progress) / 100;
  const needleAngle = -135 + (progress / 100) * 270;

  // Outer RPM segmented arc (270-degree sweep, 34 LED segments)
  const rpmSegments = 34;
  const rpmRatio = Math.min(1, Math.max(0, (rpm - 1000) / 15500));
  const activeRpmSegments = Math.round(rpmRatio * rpmSegments);

  // Major & minor ticks for 0 - 299 KM/H
  const majorTicks = [0, 50, 100, 150, 200, 250, 299];
  const minorTickCount = 30;

  // Route label for cockpit HUD
  const routeLabel =
    pathname === '/'
      ? 'HOME // MAIN STAGE'
      : `ROUTE // ${pathname.replace('/', '').replace(/\//g, ' › ').toUpperCase()}`;

  // Top Shift-Light LEDs (8 LEDs)
  const shiftLeds = Array.from({ length: 8 }, (_, idx) => {
    const threshold = 0.55 + idx * 0.055;
    const isOn = rpmRatio >= threshold;
    let color = '#10B981'; // Emerald
    if (idx >= 3 && idx <= 5) color = '#F59E0B'; // Amber
    if (idx >= 6) color = '#E31E24'; // Racing Red
    return { isOn, color, isRedline: idx >= 6 && rpmRatio >= 0.92 };
  });

  return (
    <div
      className={`fixed inset-0 z-[99999] bg-[#060608] flex flex-col items-center justify-center p-4 sm:p-6 select-none transition-all duration-300 ease-out ${
        isFadingOut ? 'opacity-0 scale-105 pointer-events-none' : 'opacity-100 scale-100'
      }`}
    >
      {/* Carbon-Fiber / Telemetry Grid Background */}
      <div
        className="absolute inset-0 opacity-25 pointer-events-none"
        style={{
          backgroundImage:
            'radial-gradient(rgba(255,255,255,0.12) 1px, transparent 1px), linear-gradient(to right, rgba(227,30,36,0.04) 1px, transparent 1px)',
          backgroundSize: '20px 20px, 60px 60px',
        }}
      />

      {/* Dynamic Radial Speed Glow */}
      <div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[520px] h-[520px] rounded-full blur-[150px] pointer-events-none transition-opacity duration-200"
        style={{
          background:
            rpm > 13500
              ? 'radial-gradient(circle, rgba(255,42,50,0.28) 0%, rgba(227,30,36,0.08) 60%, transparent 100%)'
              : 'radial-gradient(circle, rgba(227,30,36,0.18) 0%, rgba(181,18,27,0.05) 60%, transparent 100%)',
        }}
      />

      {/* Main TFT Instrument Cluster */}
      <div className="relative z-10 flex flex-col items-center max-w-md w-full">
        {/* Top Club Header & Route Pill */}
        <div className="flex flex-col items-center gap-2 mb-4">
          <div className="flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-white/[0.04] border border-white/10 backdrop-blur-md shadow-xl">
            <div className="relative w-6 h-6 rounded-full overflow-hidden border border-ssr-red/60">
              <Image src="/assets/logo.jpg" alt="SSR" fill className="object-cover" priority />
            </div>
            <span className="text-[11px] font-black tracking-[0.2em] text-white uppercase font-mono">
              SOUTHERN <span className="text-ssr-red">SUPER RIDERS</span>
            </span>
          </div>
          <span className="text-[10px] font-mono font-bold tracking-[0.25em] text-gray-400 uppercase">
            {routeLabel}
          </span>
        </div>

        {/* Sequential Shift-Light LED Strip */}
        <div className="flex items-center gap-1.5 mb-3 px-4 py-1.5 rounded-full bg-black/80 border border-white/10 shadow-inner">
          {shiftLeds.map((led, i) => (
            <span
              key={i}
              className={`w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full transition-all duration-75 ${
                led.isRedline ? 'animate-ping' : ''
              }`}
              style={{
                backgroundColor: led.isOn ? led.color : 'rgba(255,255,255,0.08)',
                boxShadow: led.isOn ? `0 0 10px ${led.color}` : 'none',
              }}
            />
          ))}
        </div>

        {/* Dual-Ring MotoGP Speedometer & RPM Cluster */}
        <div className="relative w-72 h-72 sm:w-80 sm:h-80 flex items-center justify-center">
          {/* Outer Carbon Bezel */}
          <div className="absolute inset-1 rounded-full bg-gradient-to-b from-white/[0.07] to-black/80 p-[2px] shadow-[0_0_50px_rgba(0,0,0,0.95)]">
            <div className="w-full h-full rounded-full bg-[#09090C] border border-white/5" />
          </div>

          <svg className="relative w-full h-full z-10" viewBox="0 0 300 300">
            <defs>
              <linearGradient id="ssrSpeedGrad" x1="0%" y1="100%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#38BDF8" />
                <stop offset="45%" stopColor="#F59E0B" />
                <stop offset="80%" stopColor="#E31E24" />
                <stop offset="100%" stopColor="#FF2A32" />
              </linearGradient>
              <filter id="ssrGlow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="3.5" result="blur" />
                <feComposite in="SourceGraphic" in2="blur" operator="over" />
              </filter>
            </defs>

            {/* Outer Segmented RPM Ring */}
            {Array.from({ length: rpmSegments }, (_, i) => {
              const angleDeg = -135 + (i / (rpmSegments - 1)) * 270;
              const rad = (angleDeg - 90) * (Math.PI / 180);
              const rIn = 126;
              const rOut = 136;
              const x1 = cx + rIn * Math.cos(rad);
              const y1 = cy + rIn * Math.sin(rad);
              const x2 = cx + rOut * Math.cos(rad);
              const y2 = cy + rOut * Math.sin(rad);

              const isActive = i < activeRpmSegments;
              const isRedZone = i >= rpmSegments - 7;
              const segColor = isRedZone
                ? isActive
                  ? '#FF2A32'
                  : 'rgba(227,30,36,0.2)'
                : isActive
                ? '#38BDF8'
                : 'rgba(255,255,255,0.08)';

              return (
                <line
                  key={`rpm-${i}`}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={segColor}
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  style={{
                    filter: isActive && isRedZone ? 'drop-shadow(0 0 5px #FF2A32)' : 'none',
                  }}
                />
              );
            })}

            {/* Inner Speedometer Track */}
            <circle
              cx={cx}
              cy={cy}
              r={speedRadius}
              fill="none"
              stroke="rgba(255,255,255,0.06)"
              strokeWidth="8"
              strokeDasharray={`${speedArcLength} ${speedCircumference}`}
              strokeLinecap="round"
              transform={`rotate(135 ${cx} ${cy})`}
            />

            {/* Active Glowing Speed Arc */}
            <circle
              cx={cx}
              cy={cy}
              r={speedRadius}
              fill="none"
              stroke="url(#ssrSpeedGrad)"
              strokeWidth="8"
              strokeDasharray={`${speedArcLength} ${speedCircumference}`}
              strokeDashoffset={speedStrokeOffset}
              strokeLinecap="round"
              transform={`rotate(135 ${cx} ${cy})`}
              filter="url(#ssrGlow)"
            />

            {/* Minor Micro-Ticks */}
            {Array.from({ length: minorTickCount + 1 }, (_, i) => {
              const tickAngle = -135 + (i / minorTickCount) * 270;
              const rad = (tickAngle - 90) * (Math.PI / 180);
              const x1 = cx + 92 * Math.cos(rad);
              const y1 = cy + 92 * Math.sin(rad);
              const x2 = cx + 97 * Math.cos(rad);
              const y2 = cy + 97 * Math.sin(rad);
              const reached = (i / minorTickCount) * 100 <= progress;
              return (
                <line
                  key={`minor-${i}`}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={reached ? 'rgba(255,255,255,0.65)' : 'rgba(255,255,255,0.15)'}
                  strokeWidth="1.2"
                />
              );
            })}

            {/* Major Speed Numerals */}
            {majorTicks.map((val) => {
              const tickAngle = -135 + (val / 299) * 270;
              const rad = (tickAngle - 90) * (Math.PI / 180);
              const x1 = cx + 88 * Math.cos(rad);
              const y1 = cy + 88 * Math.sin(rad);
              const x2 = cx + 98 * Math.cos(rad);
              const y2 = cy + 98 * Math.sin(rad);
              const tx = cx + 74 * Math.cos(rad);
              const ty = cy + 74 * Math.sin(rad) + 3.5;
              const isReached = speed >= val;

              return (
                <g key={val}>
                  <line
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke={isReached ? '#E31E24' : 'rgba(255,255,255,0.35)'}
                    strokeWidth="2.5"
                  />
                  <text
                    x={tx}
                    y={ty}
                    fill={isReached ? '#FFFFFF' : 'rgba(255,255,255,0.35)'}
                    fontSize="10"
                    fontWeight="900"
                    fontFamily="monospace"
                    textAnchor="middle"
                  >
                    {val}
                  </text>
                </g>
              );
            })}

            {/* Razor Racing Needle */}
            <g transform={`rotate(${needleAngle} ${cx} ${cy})`}>
              <polygon
                points={`${cx - 3.5},${cy + 14} ${cx + 3.5},${cy + 14} ${cx + 1},${cy - 108} ${cx - 1},${cy - 108}`}
                fill="#E31E24"
                filter="url(#ssrGlow)"
              />
              <line
                x1={cx}
                y1={cy - 20}
                x2={cx}
                y2={cy - 106}
                stroke="#FFFFFF"
                strokeWidth="1.4"
                strokeLinecap="round"
              />
              <circle cx={cx} cy={cy} r="13" fill="#121216" stroke="#E31E24" strokeWidth="2.5" />
              <circle cx={cx} cy={cy} r="4.5" fill="#FFFFFF" />
            </g>
          </svg>

          {/* Central TFT Digital Cockpit Overlay */}
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center pointer-events-none pt-14">
            {/* Gear Badge */}
            <div className="flex items-center gap-1.5 mb-1">
              <span
                className={`px-2.5 py-0.5 rounded-md text-[11px] font-black font-mono tracking-wider border ${
                  isNeutral
                    ? 'text-emerald-400 bg-emerald-500/15 border-emerald-500/40 shadow-[0_0_12px_rgba(16,185,129,0.4)]'
                    : 'text-white bg-ssr-red/25 border-ssr-red/60 shadow-[0_0_12px_rgba(227,30,36,0.45)]'
                }`}
              >
                GEAR {gear}
              </span>
            </div>

            {/* Digital Speed */}
            <span className="text-5xl sm:text-6xl font-black font-mono text-white tracking-tighter leading-none tabular-nums drop-shadow-[0_4px_16px_rgba(0,0,0,0.95)]">
              {speed}
            </span>

            <span className="text-[10px] font-black font-mono tracking-[0.25em] text-ssr-red uppercase mt-1">
              KM / H
            </span>

            {/* Live RPM Readout */}
            <span className="text-[10px] font-mono font-bold text-cyan-400 mt-1 tabular-nums">
              {rpm.toLocaleString()} RPM
            </span>
          </div>
        </div>

        {/* Bottom Telemetry & Segmented Throttle Bar */}
        <div className="w-full max-w-sm mt-4 p-3 rounded-2xl bg-white/[0.03] border border-white/10 backdrop-blur-xl shadow-2xl">
          {/* Assist Modes Row */}
          <div className="flex items-center justify-between text-[9px] font-mono font-bold tracking-widest uppercase text-gray-400 mb-2">
            <span className="text-emerald-400">MODE: RACE</span>
            <span>QS+ ACTIVE</span>
            <span>TC-1 • ABS-PRO</span>
          </div>

          {/* Segmented Progress / Throttle Bar */}
          <div className="flex items-center gap-1 mb-2">
            {Array.from({ length: 20 }, (_, i) => {
              const segPct = (i + 1) * 5;
              const filled = progress >= segPct;
              const isHigh = i >= 14;
              return (
                <div
                  key={i}
                  className="h-2 flex-1 rounded-sm transition-all duration-75"
                  style={{
                    backgroundColor: filled
                      ? isHigh
                        ? '#FF2A32'
                        : '#E31E24'
                      : 'rgba(255,255,255,0.08)',
                    boxShadow: filled ? '0 0 8px rgba(227,30,36,0.6)' : 'none',
                  }}
                />
              );
            })}
          </div>

          {/* Status Text */}
          <div className="flex items-center justify-between font-mono text-[11px]">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-ssr-red animate-ping" />
              <span className="text-gray-200 font-bold uppercase tracking-wider">
                {progress >= 100 ? 'READY TO RIDE' : 'FULL THROTTLE ENGAGED'}
              </span>
            </div>
            <span className="text-white font-black tabular-nums">{progress}%</span>
          </div>
        </div>
      </div>
    </div>
  );
}
