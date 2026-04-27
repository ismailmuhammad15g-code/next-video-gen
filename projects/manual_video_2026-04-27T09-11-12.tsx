import React from "react";
import { useCurrentFrame, useVideoConfig, interpolate, Easing, AbsoluteFill } from "remotion";

// =============================================================================
// COMPOSITION CONFIG
// =============================================================================
export const compositionConfig = {
  id: "GlobalRouteJourney001",
  durationInSeconds: 9,
  fps: 30,
  width: 1920,
  height: 1080,
};

// =============================================================================
// PRE-GENERATED DATA
// =============================================================================
const seededRandom = (seed: number): number => {
  const x = Math.sin(seed * 9999) * 10000;
  return x - Math.floor(x);
};

// Coordinates (normalized % positions on SVG map)
const LOCATIONS = {
  egypt: { x: 52, y: 48 },
  newyork: { x: 30, y: 40 },
  bangladesh: { x: 70, y: 55 },
};

// =============================================================================
// MAIN COMPONENT
// =============================================================================
const GlobalRouteJourney: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();

  const totalFrames = 9 * fps;

  // === PHASES ===
  const zoomOutProgress = interpolate(frame, [0, 60], [0, 1], {
    easing: Easing.out(Easing.cubic),
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const line1Progress = interpolate(frame, [60, 150], [0, 1], {
    easing: Easing.inOut(Easing.cubic),
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const line2Progress = interpolate(frame, [150, 240], [0, 1], {
    easing: Easing.inOut(Easing.cubic),
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Camera follows path
  const camX = interpolate(
    frame,
    [60, 150, 240],
    [LOCATIONS.egypt.x, LOCATIONS.newyork.x, LOCATIONS.bangladesh.x],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  const camY = interpolate(
    frame,
    [60, 150, 240],
    [LOCATIONS.egypt.y, LOCATIONS.newyork.y, LOCATIONS.bangladesh.y],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  const zoom = interpolate(
    frame,
    [0, 60, 150, 240],
    [2.5, 1.2, 1.3, 1.6],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  // Line drawing helpers
  const getLine = (from: any, to: any, progress: number) => {
    const x = from.x + (to.x - from.x) * progress;
    const y = from.y + (to.y - from.y) * progress;
    return { x, y };
  };

  const line1End = getLine(LOCATIONS.egypt, LOCATIONS.newyork, line1Progress);
  const line2End = getLine(LOCATIONS.newyork, LOCATIONS.bangladesh, line2Progress);

  // Bangladesh 3D pop
  const bdScale = interpolate(frame, [220, 260], [0.6, 1], {
    easing: Easing.out(Easing.back(1.7)),
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const bdRotate = interpolate(frame, [220, 260], [60, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill
      style={{
        background: "radial-gradient(circle at center, #0f172a, #020617)",
        overflow: "hidden",
      }}
    >
      {/* Camera wrapper */}
      <div
        style={{
          position: "absolute",
          left: `${50 - camX}%`,
          top: `${50 - camY}%`,
          width: "200%",
          height: "200%",
          transform: `scale(${zoom})`,
        }}
      >
        {/* MAP */}
        <svg
          viewBox="0 0 100 100"
          style={{
            width: "100%",
            height: "100%",
          }}
        >
          {/* Simplified continents */}
          <path
            d="M10,40 Q20,20 40,30 T70,25 T90,40 T70,60 T40,70 T10,60 Z"
            fill="#1e293b"
          />

          {/* ROUTE 1 */}
          <line
            x1={LOCATIONS.egypt.x}
            y1={LOCATIONS.egypt.y}
            x2={line1End.x}
            y2={line1End.y}
            stroke="#38bdf8"
            strokeWidth="0.6"
            strokeLinecap="round"
          />

          {/* ROUTE 2 */}
          <line
            x1={LOCATIONS.newyork.x}
            y1={LOCATIONS.newyork.y}
            x2={line2End.x}
            y2={line2End.y}
            stroke="#f472b6"
            strokeWidth="0.6"
            strokeLinecap="round"
          />

          {/* POINTS */}
          {[LOCATIONS.egypt, LOCATIONS.newyork, LOCATIONS.bangladesh].map((p, i) => (
            <circle key={i} cx={p.x} cy={p.y} r="0.8" fill="#facc15" />
          ))}
        </svg>
      </div>

      {/* Bangladesh 3D Highlight */}
      <div
        style={{
          position: "absolute",
          left: `${LOCATIONS.bangladesh.x}%`,
          top: `${LOCATIONS.bangladesh.y}%`,
          transform: `translate(-50%, -50%) perspective(800px) rotateY(${bdRotate}deg) scale(${bdScale})`,
          transformStyle: "preserve-3d",
        }}
      >
        <div
          style={{
            width: 220,
            height: 120,
            borderRadius: 20,
            background: "linear-gradient(135deg, #22c55e, #16a34a)",
            boxShadow: "0 20px 60px rgba(34,197,94,0.4)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <h1
            style={{
              margin: 0,
              fontSize: 48,
              color: "#ffffff",
              fontWeight: 800,
              textAlign: "center",
            }}
          >
            Bangladesh
          </h1>
        </div>
      </div>
    </AbsoluteFill>
  );
};

export default GlobalRouteJourney;