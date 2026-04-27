// src/TravelMap.tsx
import React, { useMemo } from 'react';
import {
  AbsoluteFill,
  Composition,
  Easing,
  interpolate,
  Sequence,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';

/* -------------------------------------------------------------------------- */
/*  Geo helpers                                                               */
/* -------------------------------------------------------------------------- */

type LatLng = { lat: number; lng: number; name: string };

const LOCATIONS: Record<'LA' | 'NY' | 'BD', LatLng> = {
  LA: { lat: 34.0522, lng: -118.2437, name: 'Los Angeles' },
  NY: { lat: 40.7128, lng: -74.006, name: 'New York' },
  BD: { lat: 23.685, lng: 90.3563, name: "Cox's Bazar, Bangladesh" },
};

const project = (p: LatLng) => ({
  x: (p.lng + 180) / 360,
  y: (90 - p.lat) / 180,
});

/* -------------------------------------------------------------------------- */
/*  World Map                                                                 */
/* -------------------------------------------------------------------------- */

const WorldMap: React.FC<{
  cx: number;
  cy: number;
  zoom: number;
  width: number;
  height: number;
}> = ({ cx, cy, zoom, width, height }) => {
  const mapW = width * zoom;
  const mapH = (width / 2) * zoom;
  const left = width / 2 - cx * mapW;
  const top = height / 2 - cy * mapH;

  return (
    <div style={{ position: 'absolute', left, top, width: mapW, height: mapH }}>
      <svg viewBox="0 0 1000 500" width={mapW} height={mapH} style={{ display: 'block' }}>
        <defs>
          <radialGradient id="ocean" cx="50%" cy="50%" r="75%">
            <stop offset="0%" stopColor="#1e3a5f" />
            <stop offset="100%" stopColor="#0a1628" />
          </radialGradient>
          <linearGradient id="land" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3a7d44" />
            <stop offset="100%" stopColor="#264d2e" />
          </linearGradient>
        </defs>

        <rect width="1000" height="500" fill="url(#ocean)" />

        <g fill="url(#land)" stroke="#1a3a22" strokeWidth="0.5">
          <path d="M120,120 Q180,80 250,100 L300,140 L320,200 L290,260 L240,290 L180,280 L130,230 L100,180 Z" />
          <path d="M270,310 L310,300 L330,360 L320,420 L290,460 L260,440 L250,380 Z" />
          <path d="M480,120 L540,110 L560,150 L530,180 L490,170 Z" />
          <path d="M490,200 L560,200 L580,260 L560,340 L520,380 L490,360 L470,300 Z" />
          <path d="M560,110 L780,100 L840,140 L820,200 L760,230 L680,220 L600,200 L570,160 Z" />
          <path d="M680,220 L720,225 L730,270 L700,290 L680,260 Z" />
          <path d="M780,260 L820,255 L830,285 L790,290 Z" />
          <path d="M820,340 L880,335 L890,380 L840,390 L815,365 Z" />
        </g>

        <g stroke="#ffffff10" strokeWidth="0.5">
          {Array.from({ length: 11 }).map((_, i) => (
            <line key={`h${i}`} x1="0" y1={i * 50} x2="1000" y2={i * 50} />
          ))}
          {Array.from({ length: 11 }).map((_, i) => (
            <line key={`v${i}`} x1={i * 100} y1="0" x2={i * 100} y2="500" />
          ))}
        </g>
      </svg>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/*  Pin                                                                       */
/* -------------------------------------------------------------------------- */

const Pin: React.FC<{
  x: number;
  y: number;
  label: string;
  appearAt: number;
  color?: string;
}> = ({ x, y, label, appearAt, color = '#ff3860' }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const scale = spring({
    frame: frame - appearAt,
    fps,
    config: { damping: 12, stiffness: 120 },
  });

  if (frame < appearAt) return null;

  const pulse = 1 + Math.sin((frame - appearAt) / 8) * 0.15;

  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        transform: `translate(-50%, -100%) scale(${scale})`,
      }}
    >
      <div
        style={{
          position: 'absolute',
          left: '50%',
          bottom: -10,
          width: 24 * pulse,
          height: 24 * pulse,
          borderRadius: '50%',
          background: `${color}55`,
          transform: 'translate(-50%, 50%)',
        }}
      />
      <svg width="40" height="56" viewBox="0 0 40 56">
        <path
          d="M20 0 C9 0 0 9 0 20 C0 36 20 56 20 56 C20 56 40 36 40 20 C40 9 31 0 20 0 Z"
          fill={color}
          stroke="white"
          strokeWidth="2"
        />
        <circle cx="20" cy="20" r="7" fill="white" />
      </svg>
      <div
        style={{
          position: 'absolute',
          top: -34,
          left: '50%',
          transform: 'translateX(-50%)',
          background: 'rgba(0,0,0,0.75)',
          color: 'white',
          padding: '6px 12px',
          borderRadius: 6,
          fontFamily: 'sans-serif',
          fontSize: 14,
          fontWeight: 600,
          whiteSpace: 'nowrap',
        }}
      >
        {label}
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/*  Flight Path                                                               */
/* -------------------------------------------------------------------------- */

const FlightPath: React.FC<{
  from: { x: number; y: number };
  to: { x: number; y: number };
  progress: number;
  color?: string;
}> = ({ from, to, progress, color = '#ffd166' }) => {
  const mx = (from.x + to.x) / 2;
  const my = (from.y + to.y) / 2 - Math.hypot(to.x - from.x, to.y - from.y) * 0.25;
  const path = `M ${from.x} ${from.y} Q ${mx} ${my} ${to.x} ${to.y}`;

  return (
    <svg
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        overflow: 'visible',
      }}
    >
      <defs>
        <filter id="glow">
          <feGaussianBlur stdDeviation="3" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <path
        d={path}
        fill="none"
        stroke={color}
        strokeWidth={4}
        strokeDasharray="2000"
        strokeDashoffset={2000 * (1 - progress)}
        strokeLinecap="round"
        filter="url(#glow)"
      />
    </svg>
  );
};

/* -------------------------------------------------------------------------- */
/*  3D Landmark                                                               */
/* -------------------------------------------------------------------------- */

const ThreeDLandmark: React.FC<{ startAt: number }> = ({ startAt }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const local = frame - startAt;

  const enter = spring({ frame: local, fps, config: { damping: 14 } });
  const rotateY = interpolate(local, [0, 120], [0, 360], {
    extrapolateRight: 'extend',
  });
  const float = Math.sin(local / 12) * 8;

  if (local < 0) return null;

  const faces = [
    { t: 'translateZ(160px)', bg: '#0d7c66' },
    { t: 'rotateY(180deg) translateZ(160px)', bg: '#0a5e4d' },
    { t: 'rotateY(90deg) translateZ(160px)', bg: '#129c82' },
    { t: 'rotateY(-90deg) translateZ(160px)', bg: '#086b58' },
    { t: 'rotateX(90deg) translateZ(160px)', bg: '#1ab394' },
    { t: 'rotateX(-90deg) translateZ(160px)', bg: '#054d3f' },
  ];

  return (
    <AbsoluteFill
      style={{ justifyContent: 'center', alignItems: 'center', perspective: 1200 }}
    >
      <div
        style={{
          transform: `scale(${enter}) translateY(${float}px) rotateY(${rotateY}deg) rotateX(-15deg)`,
          transformStyle: 'preserve-3d',
          width: 320,
          height: 320,
        }}
      >
        {faces.map((face, i) => (
          <div
            key={i}
            style={{
              position: 'absolute',
              inset: 0,
              transform: face.t,
              background: face.bg,
              border: '3px solid #ffd166',
              borderRadius: 12,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              alignItems: 'center',
              fontFamily: 'sans-serif',
              color: 'white',
              boxShadow: 'inset 0 0 60px rgba(0,0,0,0.4)',
              backfaceVisibility: 'hidden',
            }}
          >
            <div style={{ fontSize: 64 }}>🏖️</div>
            <div style={{ fontSize: 22, fontWeight: 800, marginTop: 12 }}>
              Cox's Bazar
            </div>
            <div style={{ fontSize: 14, opacity: 0.85, marginTop: 6 }}>
              World's longest beach
            </div>
            <div style={{ fontSize: 12, opacity: 0.7, marginTop: 4 }}>🇧🇩 Bangladesh</div>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

/* -------------------------------------------------------------------------- */
/*  Title                                                                     */
/* -------------------------------------------------------------------------- */

const Title: React.FC<{ text: string; durationInFrames: number }> = ({
  text,
  durationInFrames,
}) => {
  const frame = useCurrentFrame();
  const opacity = interpolate(
    frame,
    [0, 15, durationInFrames - 15, durationInFrames],
    [0, 1, 1, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  );
  return (
    <div
      style={{
        position: 'absolute',
        top: 50,
        left: '50%',
        transform: 'translateX(-50%)',
        opacity,
        background: 'rgba(0,0,0,0.7)',
        color: 'white',
        padding: '14px 28px',
        borderRadius: 999,
        fontFamily: 'sans-serif',
        fontSize: 26,
        fontWeight: 700,
        letterSpacing: 0.5,
      }}
    >
      {text}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/*  Main composition component (defined BEFORE RemotionRoot)                  */
/* -------------------------------------------------------------------------- */

export const TravelMap: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, durationInFrames } = useVideoConfig();

  const T = useMemo(
    () => ({
      laZoomIn: [0, 60] as const,
      laHold: [60, 120] as const,
      laToNy: [120, 240] as const,
      nyHold: [240, 300] as const,
      nyToBd: [300, 450] as const,
      bdHold: [450, 510] as const,
      bd3D: [510, durationInFrames] as const,
    }),
    [durationInFrames]
  );

  const la = project(LOCATIONS.LA);
  const ny = project(LOCATIONS.NY);
  const bd = project(LOCATIONS.BD);

  let cx = la.x;
  let cy = la.y;
  let zoom = 1;

  if (frame <= T.laZoomIn[1]) {
    const t = interpolate(frame, [T.laZoomIn[0], T.laZoomIn[1]], [0, 1], {
      easing: Easing.inOut(Easing.cubic),
      extrapolateRight: 'clamp',
    });
    zoom = interpolate(t, [0, 1], [1.2, 4.5]);
    cx = la.x;
    cy = la.y;
  } else if (frame <= T.laHold[1]) {
    zoom = 4.5;
    cx = la.x;
    cy = la.y;
  } else if (frame <= T.laToNy[1]) {
    const t = interpolate(frame, [T.laToNy[0], T.laToNy[1]], [0, 1], {
      easing: Easing.inOut(Easing.cubic),
      extrapolateRight: 'clamp',
    });
    cx = interpolate(t, [0, 1], [la.x, ny.x]);
    cy = interpolate(t, [0, 1], [la.y, ny.y]);
    zoom = interpolate(t, [0, 0.5, 1], [4.5, 2.5, 4.5]);
  } else if (frame <= T.nyHold[1]) {
    zoom = 4.5;
    cx = ny.x;
    cy = ny.y;
  } else if (frame <= T.nyToBd[1]) {
    const t = interpolate(frame, [T.nyToBd[0], T.nyToBd[1]], [0, 1], {
      easing: Easing.inOut(Easing.cubic),
      extrapolateRight: 'clamp',
    });
    cx = interpolate(t, [0, 1], [ny.x, bd.x]);
    cy = interpolate(t, [0, 1], [ny.y, bd.y]);
    zoom = interpolate(t, [0, 0.5, 1], [4.5, 1.8, 4.5]);
  } else {
    zoom = 4.5;
    cx = bd.x;
    cy = bd.y;
  }

  const toScreen = (p: { x: number; y: number }) => {
    const mapW = width * zoom;
    const mapH = (width / 2) * zoom;
    const left = width / 2 - cx * mapW;
    const top = height / 2 - cy * mapH;
    return { x: left + p.x * mapW, y: top + p.y * mapH };
  };

  const laScreen = toScreen(la);
  const nyScreen = toScreen(ny);
  const bdScreen = toScreen(bd);

  const laNyProgress = interpolate(
    frame,
    [T.laToNy[0] + 10, T.laToNy[1] - 10],
    [0, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  );
  const nyBdProgress = interpolate(
    frame,
    [T.nyToBd[0] + 10, T.nyToBd[1] - 10],
    [0, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  );

  const show3D = frame >= T.bd3D[0];

  return (
    <AbsoluteFill style={{ background: '#020812' }}>
      <AbsoluteFill style={{ opacity: show3D ? 0.25 : 1 }}>
        <WorldMap cx={cx} cy={cy} zoom={zoom} width={width} height={height} />

        {frame >= T.laToNy[0] && (
          <FlightPath from={laScreen} to={nyScreen} progress={laNyProgress} />
        )}
        {frame >= T.nyToBd[0] && (
          <FlightPath
            from={nyScreen}
            to={bdScreen}
            progress={nyBdProgress}
            color="#06d6a0"
          />
        )}

        <Pin x={laScreen.x} y={laScreen.y} label="Los Angeles" appearAt={20} />
        {frame >= T.laToNy[1] - 30 && (
          <Pin
            x={nyScreen.x}
            y={nyScreen.y}
            label="New York"
            appearAt={T.laToNy[1] - 30}
            color="#118ab2"
          />
        )}
        {frame >= T.nyToBd[1] - 30 && (
          <Pin
            x={bdScreen.x}
            y={bdScreen.y}
            label="Bangladesh"
            appearAt={T.nyToBd[1] - 30}
            color="#06d6a0"
          />
        )}
      </AbsoluteFill>

      <Sequence from={T.laZoomIn[0]} durationInFrames={T.laHold[1]}>
        <Title text="📍 Starting in Los Angeles" durationInFrames={T.laHold[1]} />
      </Sequence>
      <Sequence from={T.laToNy[0]} durationInFrames={T.laToNy[1] - T.laToNy[0]}>
        <Title text="✈️ LA → New York" durationInFrames={T.laToNy[1] - T.laToNy[0]} />
      </Sequence>
      <Sequence from={T.nyToBd[0]} durationInFrames={T.nyToBd[1] - T.nyToBd[0]}>
        <Title text="✈️ New York → Bangladesh" durationInFrames={T.nyToBd[1] - T.nyToBd[0]} />
      </Sequence>

      {show3D && <ThreeDLandmark startAt={T.bd3D[0]} />}
    </AbsoluteFill>
  );
};

/* -------------------------------------------------------------------------- */
/*  Root — defined AFTER TravelMap so reference is guaranteed                 */
/* -------------------------------------------------------------------------- */

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="TravelMap"
      component={TravelMap}
      durationInFrames={600}
      fps={30}
      width={1920}
      height={1080}
    />
  );
};