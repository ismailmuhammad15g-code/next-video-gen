import React from 'https://esm.sh/react@18.2.0';
import ReactDOM from 'https://esm.sh/react-dom@18.2.0/client';

// MapJourney.tsx - Remotion Composition
// This file is designed to be used inside a Remotion project.
// It animates a journey along a path on a stylized map with markers,
// a moving vehicle, and animated location labels.

const MapJourneyCode = `import React from 'react';
import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
  spring,
  Sequence,
  Img,
} from 'remotion';

interface Waypoint {
  x: number;
  y: number;
  label: string;
}

interface MapJourneyProps {
  waypoints?: Waypoint[];
  backgroundColor?: string;
  pathColor?: string;
  travelerEmoji?: string;
  title?: string;
}

const defaultWaypoints: Waypoint[] = [
  { x: 200, y: 600, label: 'San Francisco' },
  { x: 600, y: 450, label: 'Denver' },
  { x: 1000, y: 350, label: 'Chicago' },
  { x: 1400, y: 280, label: 'New York' },
  { x: 1700, y: 500, label: 'Miami' },
];

// Build a smooth SVG path from waypoints using quadratic curves
const buildPath = (points: Waypoint[]): string => {
  if (points.length === 0) return '';
  let d = \`M \${points[0].x} \${points[0].y}\`;
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    const cx = (prev.x + curr.x) / 2;
    const cy = (prev.y + curr.y) / 2 - 40;
    d += \` Q \${cx} \${cy}, \${curr.x} \${curr.y}\`;
  }
  return d;
};

export const MapJourney: React.FC<MapJourneyProps> = ({
  waypoints = defaultWaypoints,
  backgroundColor = '#0f172a',
  pathColor = '#fbbf24',
  travelerEmoji = '✈️',
  title = 'Cross-Country Adventure',
}) => {
  const frame = useCurrentFrame();
  const { durationInFrames, fps, width, height } = useVideoConfig();

  const pathD = buildPath(waypoints);
  const pathRef = React.useRef<SVGPathElement>(null);
  const [pathLength, setPathLength] = React.useState(0);

  React.useEffect(() => {
    if (pathRef.current) {
      setPathLength(pathRef.current.getTotalLength());
    }
  }, [pathD]);

  // Overall progress 0 -> 1 across the composition
  const progress = interpolate(
    frame,
    [0, durationInFrames - 30],
    [0, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  );

  // Path drawing animation
  const drawnLength = pathLength * progress;

  // Position of the traveler along the path
  const travelerPos = React.useMemo(() => {
    if (!pathRef.current || pathLength === 0) {
      return { x: waypoints[0].x, y: waypoints[0].y, angle: 0 };
    }
    const distance = pathLength * progress;
    const point = pathRef.current.getPointAtLength(distance);
    const ahead = pathRef.current.getPointAtLength(
      Math.min(distance + 1, pathLength)
    );
    const angle = (Math.atan2(ahead.y - point.y, ahead.x - point.x) * 180) / Math.PI;
    return { x: point.x, y: point.y, angle };
  }, [progress, pathLength, waypoints]);

  // Title animation
  const titleSpring = spring({
    frame,
    fps,
    config: { damping: 12, stiffness: 100 },
  });
  const titleY = interpolate(titleSpring, [0, 1], [-80, 60]);
  const titleOpacity = interpolate(titleSpring, [0, 1], [0, 1]);

  return (
    <AbsoluteFill style={{ backgroundColor }}>
      {/* Grid background */}
      <svg
        width={width}
        height={height}
        style={{ position: 'absolute', top: 0, left: 0 }}
      >
        <defs>
          <pattern
            id="grid"
            width="80"
            height="80"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 80 0 L 0 0 0 80"
              fill="none"
              stroke="#1e293b"
              strokeWidth="1"
            />
          </pattern>
          <filter id="glow">
            <feGaussianBlur stdDeviation="4" result="coloredBlur" />
            <feMerge>
              <feMergeNode in="coloredBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <rect width={width} height={height} fill="url(#grid)" />

        {/* Decorative dots representing cities */}
        {Array.from({ length: 40 }).map((_, i) => {
          const dx = (i * 137) % width;
          const dy = (i * 271) % height;
          return (
            <circle
              key={i}
              cx={dx}
              cy={dy}
              r={2}
              fill="#334155"
              opacity={0.6}
            />
          );
        })}

        {/* The full path (faint) */}
        <path
          d={pathD}
          fill="none"
          stroke="#475569"
          strokeWidth="6"
          strokeDasharray="12 8"
          strokeLinecap="round"
        />

        {/* The