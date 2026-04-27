// MapAnimation.tsx
import { useCurrentFrame, useVideoConfig, interpolate, Easing, AbsoluteFill, Sequence } from "remotion";
import { useEffect, useRef, useState } from "react";

// ============================================================
// CONSTANTS & CONFIG
// ============================================================
const LOCATIONS = {
  LA: { lat: 34.0522, lng: -118.2437, name: "Los Angeles", color: "#FF6B6B" },
  NY: { lat: 40.7128, lng: -74.006, name: "New York", color: "#4ECDC4" },
  BD: { lat: 23.8103, lng: 90.4125, name: "Dhaka, Bangladesh", color: "#45B7D1" },
};

const BANGLADESH_PLACES = [
  {
    name: "Cox's Bazar",
    description: "World's longest natural sea beach",
    lat: 21.4272,
    lng: 92.0058,
    icon: "🏖️",
    color: "#FF9F43",
  },
  {
    name: "Sundarbans",
    description: "Largest mangrove forest in the world",
    lat: 21.9497,
    lng: 89.1833,
    icon: "🌿",
    color: "#10AC84",
  },
  {
    name: "Srimangal",
    description: "Tea capital of Bangladesh",
    lat: 24.3065,
    lng: 91.7317,
    icon: "🍵",
    color: "#1DD1A1",
  },
];

// ============================================================
// HELPERS
// ============================================================

// Convert lat/lng to SVG x/y on a simple equirectangular projection
function latLngToXY(
  lat: number,
  lng: number,
  width: number,
  height: number,
  centerLat: number,
  centerLng: number,
  scale: number
): { x: number; y: number } {
  const x = width / 2 + ((lng - centerLng) * scale * width) / 360;
  const y = height / 2 - ((lat - centerLat) * scale * height) / 180;
  return { x, y };
}

function easeInOut(t: number): number {
  return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
}

// ============================================================
// SCENE TIMINGS (in frames at 30fps)
// ============================================================
const SCENE = {
  LA_ZOOM_OUT_START: 0,
  LA_ZOOM_OUT_END: 60,
  LINE_LA_NY_START: 60,
  LINE_LA_NY_END: 150,
  NY_PAUSE: 150,
  NY_PAUSE_END: 180,
  LINE_NY_BD_START: 180,
  LINE_NY_BD_END: 330,
  BD_ARRIVE: 330,
  BD_PLACES_START: 360,
  BD_PLACES_END: 480,
  TOTAL: 510,
};

// ============================================================
// MAP BACKGROUND (SVG World Map simplified)
// ============================================================
const WorldMapSVG: React.FC<{
  centerLat: number;
  centerLng: number;
  scale: number;
  width: number;
  height: number;
}> = ({ centerLat, centerLng, scale, width, height }) => {
  // Simplified continent outlines as SVG paths (approximate)
  const continents = [
    // North America (approximate)
    {
      id: "north-america",
      color: "#2D4A3E",
      path: `M ${latLngToXY(70, -140, width, height, centerLat, centerLng, scale).x} ${latLngToXY(70, -140, width, height, centerLat, centerLng, scale).y}
             L ${latLngToXY(70, -60, width, height, centerLat, centerLng, scale).x} ${latLngToXY(70, -60, width, height, centerLat, centerLng, scale).y}
             L ${latLngToXY(25, -60, width, height, centerLat, centerLng, scale).x} ${latLngToXY(25, -60, width, height, centerLat, centerLng, scale).y}
             L ${latLngToXY(15, -85, width, height, centerLat, centerLng, scale).x} ${latLngToXY(15, -85, width, height, centerLat, centerLng, scale).y}
             L ${latLngToXY(30, -110, width, height, centerLat, centerLng, scale).x} ${latLngToXY(30, -110, width, height, centerLat, centerLng, scale).y}
             L ${latLngToXY(50, -125, width, height, centerLat, centerLng, scale).x} ${latLngToXY(50, -125, width, height, centerLat, centerLng, scale).y}
             Z`,
    },
    // South America
    {
      id: "south-america",
      color: "#2D4A3E",
      path: `M ${latLngToXY(12, -72, width, height, centerLat, centerLng, scale).x} ${latLngToXY(12, -72, width, height, centerLat, centerLng, scale).y}
             L ${latLngToXY(12, -50, width, height, centerLat, centerLng, scale).x} ${latLngToXY(12, -50, width, height, centerLat, centerLng, scale).y}
             L ${latLngToXY(-55, -65, width, height, centerLat, centerLng, scale).x} ${latLngToXY(-55, -65, width, height, centerLat, centerLng, scale).y}
             L ${latLngToXY(-55, -75, width, height, centerLat, centerLng, scale).x} ${latLngToXY(-55, -75, width, height, centerLat, centerLng, scale).y}
             Z`,
    },
    // Europe
    {
      id: "europe",
      color: "#2D4A3E",
      path: `M ${latLngToXY(70, -10, width, height, centerLat, centerLng, scale).x} ${latLngToXY(70, -10, width, height, centerLat, centerLng, scale).y}
             L ${latLngToXY(70, 40, width, height, centerLat, centerLng, scale).x} ${latLngToXY(70, 40, width, height, centerLat, centerLng, scale).y}
             L ${latLngToXY(35, 40, width, height, centerLat, centerLng, scale).x} ${latLngToXY(35, 40, width, height, centerLat, centerLng, scale).y}
             L ${latLngToXY(35, -10, width, height, centerLat, centerLng, scale).x} ${latLngToXY(35, -10, width, height, centerLat, centerLng, scale).y}
             Z`,
    },
    // Africa
    {
      id: "africa",
      color: "#2D4A3E",
      path: `M ${latLngToXY(37, -5, width, height, centerLat, centerLng, scale).x} ${latLngToXY(37, -5, width, height, centerLat, centerLng, scale).y}
             L ${latLngToXY(37, 50, width, height, centerLat, centerLng, scale).x} ${latLngToXY(37, 50, width, height, centerLat, centerLng, scale).y}
             L ${latLngToXY(-35, 35, width, height, centerLat, centerLng, scale).x} ${latLngToXY(-35, 35, width, height, centerLat, centerLng, scale).y}
             L ${latLngToXY(-35, 15, width, height, centerLat, centerLng, scale).x} ${latLngToXY(-35, 15, width, height, centerLat, centerLng, scale).y}
             L ${latLngToXY(5, -5, width, height, centerLat, centerLng, scale).x} ${latLngToXY(5, -5, width, height, centerLat, centerLng, scale).y}
             Z`,
    },
    // Asia
    {
      id: "asia",
      color: "#2D4A3E",
      path: `M ${latLngToXY(70, 40, width, height, centerLat, centerLng, scale).x} ${latLngToXY(70, 40, width, height, centerLat, centerLng, scale).y}
             L ${latLngToXY(70, 140, width, height, centerLat, centerLng, scale).x} ${latLngToXY(70, 140, width, height, centerLat, centerLng, scale).y}
             L ${latLngToXY(10, 140, width, height, centerLat, centerLng, scale).x} ${latLngToXY(10, 140, width, height, centerLat, centerLng, scale).y}
             L ${latLngToXY(10, 60, width, height, centerLat, centerLng, scale).x} ${latLngToXY(10, 60, width, height, centerLat, centerLng, scale).y}
             L ${latLngToXY(35, 40, width, height, centerLat, centerLng, scale).x} ${latLngToXY(35, 40, width, height, centerLat, centerLng, scale).y}
             Z`,
    },
    // Australia
    {
      id: "australia",
      color: "#2D4A3E",
      path: `M ${latLngToXY(-15, 115, width, height, centerLat, centerLng, scale).x} ${latLngToXY(-15, 115, width, height, centerLat, centerLng, scale).y}
             L ${latLngToXY(-15, 150, width, height, centerLat, centerLng, scale).x} ${latLngToXY(-15, 150, width, height, centerLat, centerLng, scale).y}
             L ${latLngToXY(-40, 150, width, height, centerLat, centerLng, scale).x} ${latLngToXY(-40, 150, width, height, centerLat, centerLng, scale).y}
             L ${latLngToXY(-40, 115, width, height, centerLat, centerLng, scale).x} ${latLngToXY(-40, 115, width, height, centerLat, centerLng, scale).y}
             Z`,
    },
  ];

  return (
    <g>
      {continents.map((c) => (
        <path key={c.id} d={c.path} fill={c.color} stroke="#4A7A6A" strokeWidth={1} opacity={0.85} />
      ))}
    </g>
  );
};

// ============================================================
// ANIMATED FLIGHT LINE
// ============================================================
const FlightLine: React.FC<{
  fromLat: number;
  fromLng: number;
  toLat: number;
  toLng: number;
  progress: number;
  centerLat: number;
  centerLng: number;
  scale: number;
  width: number;
  height: number;
  color: string;
}> = ({ fromLat, fromLng, toLat, toLng, progress, centerLat, centerLng, scale, width, height, color }) => {
  const steps = 60;
  const points: { x: number; y: number }[] = [];

  for (let i = 0; i <= steps * progress; i++) {
    const t = i / steps;
    // Great circle interpolation (simplified arc)
    const lat = fromLat + (toLat - fromLat) * t;
    const lng = fromLng + (toLng - fromLng) * t;
    // Add arc height
    const arcHeight = Math.sin(t * Math.PI) * 8;
    const pos = latLngToXY(lat + arcHeight, lng, width, height, centerLat, centerLng, scale);
    points.push(pos);
  }

  if (points.length < 2) return null;

  const pathD = points.reduce((acc, p, i) => {
    return acc + (i === 0 ? `M ${p.x} ${p.y}` : ` L ${p.x} ${p.y}`);
  }, "");

  const head = points[points.length - 1];

  return (
    <g>
      {/* Glow effect */}
      <path d={pathD} stroke={color} strokeWidth={6} fill="none" opacity={0.2} strokeLinecap="round" />
      {/* Main line */}
      <path
        d={pathD}
        stroke={color}
        strokeWidth={2.5}
        fill="none"
        opacity={0.9}
        strokeLinecap="round"
        strokeDasharray="8 4"
      />
      {/* Plane head */}
      {progress > 0.01 && (
        <circle cx={head.x} cy={head.y} r={5} fill={color} stroke="white" strokeWidth={2} />
      )}
    </g>
  );
};

// ============================================================
// LOCATION PIN
// ============================================================
const LocationPin: React.FC<{
  x: number;
  y: number;
  name: string;
  color: string;
  scale?: number;
  showLabel?: boolean;
  pulse?: boolean;
}> = ({ x, y, name, color, scale = 1, showLabel = true, pulse = false }) => {
  return (
    <g transform={`translate(${x}, ${y})`}>
      {pulse && (
        <>
          <circle r={20} fill={color} opacity={0.15} />
          <circle r={14} fill={color} opacity={0.2} />
        </>
      )}
      <circle r={7 * scale} fill={color} stroke="white" strokeWidth={2 * scale} />
      <circle r={3 * scale} fill="white" />
      {showLabel && (
        <>
          <rect
            x={10 * scale}
            y={-12 * scale}
            width={name.length * 7 * scale}
            height={18 * scale}
            rx={4 * scale}
            fill="rgba(0,0,0,0.7)"
          />
          <text
            x={14 * scale}
            y={2 * scale}
            fill="white"
            fontSize={11 * scale}
            fontFamily="Arial, sans-serif"
            fontWeight="bold"
          >
            {name}
          </text>
        </>
      )}
    </g>
  );
};

// ============================================================
// 3D CARD COMPONENT
// ============================================================
const Card3D: React.FC<{
  place: (typeof BANGLADESH_PLACES)[0];
  index: number;
  progress: number;
  totalCards: number;
}> = ({ place, index, progress, totalCards }) => {
  const delay = index * 0.2;
  const cardProgress = Math.max(0, Math.min(1, (progress - delay) / 0.4));
  const rotateY = interpolate(cardProgress, [0, 1], [90, 0]);
  const opacity = interpolate(cardProgress, [0, 0.3, 1], [0, 1, 1]);
  const translateY = interpolate(cardProgress, [0, 1], [40, 0]);

  const cardWidth = 200;
  const cardHeight = 240;
  const spacing = 220;
  const startX = -(((totalCards - 1) * spacing) / 2);
  const x = startX + index * spacing;

  return (
    <div
      style={{
        position: "absolute",
        left: "50%",
        top: "50%",
        transform: `translate(${x - cardWidth / 2}px, ${-cardHeight / 2 + translateY}px)`,
        opacity,
        perspective: "800px",
      }}
    >
      <div
        style={{
          width: cardWidth,
          height: cardHeight,
          background: `linear-gradient(135deg, ${place.color}22, ${place.color}44)`,
          backdropFilter: "blur(10px)",
          border: `2px solid ${place.color}88`,
          borderRadius: 16,
          padding: 20,
          boxShadow: `0 20px 60px ${place.color}44, 0 0 0 1px ${place.color}22`,
          transform: `rotateY(${rotateY}deg)`,
          transformStyle: "preserve-3d",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 12,
        }}
      >
        {/* Icon */}
        <div
          style={{
            fontSize: 48,
            filter: "drop-shadow(0 4px 8px rgba(0,0,0,0.3))",
            transform: "translateZ(20px)",
          }}
        >
          {place.icon}
        </div>
        {/* Name */}
        <div
          style={{
            color: "white",
            fontSize: 16,
            fontWeight: "bold",
            fontFamily: "Arial, sans-serif",
            textAlign: "center",
            textShadow: "0 2px 4px rgba(0,0,0,0.5)",
          }}
        >
          {place.name}
        </div>
        {/* Divider */}
        <div
          style={{
            width: "80%",
            height: 1,
            background: `linear-gradient(90deg, transparent, ${place.color}, transparent)`,
          }}
        />
        {/* Description */}
        <div
          style={{
            color: "rgba(255,255,255,0.8)",
            fontSize: 12,
            fontFamily: "Arial, sans-serif",
            textAlign: "center",
            lineHeight: 1.5,
          }}
        >
          {place.description}
        </div>
        {/* Bottom badge */}
        <div
          style={{
            background: place.color,
            color: "white",
            fontSize: 10,
            fontFamily: "Arial, sans-serif",
            fontWeight: "bold",
            padding: "4px 12px",
            borderRadius: 20,
            letterSpacing: 1,
          }}
        >
          MUST VISIT
        </div>
      </div>
    </div>
  );
};

// ============================================================
// HUD OVERLAY
// ============================================================
const HUD: React.FC<{ from: string; to: string; progress: number }> = ({ from, to, progress }) => (
  <div
    style={{
      position: "absolute",
      bottom: 40,
      left: "50%",
      transform: "translateX(-50%)",
      background: "rgba(0,0,0,0.6)",
      backdropFilter: "blur(8px)",
      border: "1px solid rgba(255,255,255,0.2)",
      borderRadius: 12,
      padding: "12px 28px",
      display: "flex",
      alignItems: "center",
      gap: 16,
      fontFamily: "Arial, sans-serif",
    }}
  >
    <span style={{ color: "#FF6B6B", fontWeight: "bold", fontSize: 14 }}>{from}</span>
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 4,
        flex: 1,
        minWidth: 120,
      }}
    >
      <div
        style={{
          height: 3,
          background: "rgba(255,255,255,0.2)",
          flex: 1,
          borderRadius: 2,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            height: "100%",
            width: `${progress * 100}%`,
            background: "linear-gradient(90deg, #FF6B6B, #4ECDC4)",
            borderRadius: 2,
          }}
        />
      </div>
      <span style={{ color: "white", fontSize: 16 }}>✈️</span>
    </div>
    <span style={{ color: "#4ECDC4", fontWeight: "bold", fontSize: 14 }}>{to}</span>
  </div>
);

// ============================================================
// TITLE OVERLAY
// ============================================================
const TitleOverlay: React.FC<{ title: string; subtitle?: string; opacity: number }> = ({
  title,
  subtitle,
  opacity,
}) => (
  <div
    style={{
      position: "absolute",
      top: 40,
      left: "50%",
      transform: "translateX(-50%)",
      textAlign: "center",
      opacity,
    }}
  >
    <div
      style={{
        color: "white",
        fontSize: 28,
        fontWeight: "bold",
        fontFamily: "Arial, sans-serif",
        textShadow: "0 2px 20px rgba(0,0,0,0.8)",
        letterSpacing: 2,
      }}
    >
      {title}
    </div>
    {subtitle && (
      <div
        style={{
          color: "rgba(255,255,255,0.7)",
          fontSize: 14,
          fontFamily: "Arial, sans-serif",
          marginTop: 6,
          letterSpacing: 1,
        }}
      >
        {subtitle}
      </div>
    )}
  </div>
);

// ============================================================
// GRID LINES
// ============================================================
const GridLines: React.FC<{
  width: number;
  height: number;
  centerLat: number;
  centerLng: number;
  scale: number;
}> = ({ width, height, centerLat, centerLng, scale }) => {
  const lines = [];
  // Latitude lines every 30 degrees
  for (let lat = -90; lat <= 90; lat += 30) {
    const y1 = latLngToXY(lat, -180, width, height, centerLat, centerLng, scale).y;
    lines.push(
      <line key={`lat-${lat}`} x1={0} y1={y1} x2={width} y2={y1} stroke="rgba(255,255,255,0.05)" strokeWidth={1} />
    );
  }
  // Longitude lines every 30 degrees
  for (let lng = -180; lng <= 180; lng += 30) {
    const x1 = latLngToXY(0, lng, width, height, centerLat, centerLng, scale).x;
    lines.push(
      <line key={`lng-${lng}`} x1={x1} y1={0} x2={x1} y2={height} stroke="rgba(255,255,255,0.05)" strokeWidth={1} />
    );
  }
  return <g>{lines}</g>;
};

// ============================================================
// MAIN MAP ANIMATION COMPOSITION
// ============================================================
export const MapAnimation: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();

  // ---- CAMERA STATE ----
  // Phase 1: Zoom out from LA (frames 0-60)
  // Phase 2: Follow line LA → NY (frames 60-150)
  // Phase 3: Follow line NY → BD (frames 180-330)
  // Phase 4: BD showcase (frames 330-480)

  let centerLat: number;
  let centerLng: number;
  let mapScale: number;

  if (frame < SCENE.LA_ZOOM_OUT_END) {
    // Zoom out from LA
    const t = easeInOut(frame / SCENE.LA_ZOOM_OUT_END);
    centerLat = LOCATIONS.LA.lat;
    centerLng = LOCATIONS.LA.lng;
    mapScale = interpolate(t, [0, 1], [8, 3]);
  } else if (frame < SCENE.LINE_LA_NY_END) {
    // Camera follows LA → NY line
    const t = easeInOut((frame - SCENE.LA_ZOOM_OUT_END) / (SCENE.LINE_LA_NY_END - SCENE.LA_ZOOM_OUT_END));
    centerLat = interpolate(t, [0, 1], [LOCATIONS.LA.lat, LOCATIONS.NY.lat]);
    centerLng = interpolate(t, [0, 1], [LOCATIONS.LA.lng, LOCATIONS.NY.lng]);
    mapScale = 3;
  } else if (frame < SCENE.NY_PAUSE_END) {
    // Pause at NY
    centerLat = LOCATIONS.NY.lat;
    centerLng = LOCATIONS.NY.lng;
    mapScale = 3;
  } else if (frame < SCENE.LINE_NY_BD_END) {
    // Camera follows NY → BD line
    const t = easeInOut((frame - SCENE.NY_PAUSE_END) / (SCENE.LINE_NY_BD_END - SCENE.NY_PAUSE_END));
    centerLat = interpolate(t, [0, 1], [LOCATIONS.NY.lat, LOCATIONS.BD.lat]);
    centerLng = interpolate(t, [0, 1], [LOCATIONS.NY.lng, LOCATIONS.BD.lng]);
    mapScale = interpolate(t, [0, 0.5, 1], [3, 2, 3.5]);
  } else {
    // At BD
    const t = Math.min(1, (frame - SCENE.BD_ARRIVE) / 60);
    centerLat = LOCATIONS.BD.lat;
    centerLng = LOCATIONS.BD.lng;
    mapScale = interpolate(easeInOut(t), [0, 1], [3.5, 5]);
  }

  // ---- LINE PROGRESS ----
  const lineLA_NY_progress =
    frame < SCENE.LINE_LA_NY_START
      ? 0
      : frame > SCENE.LINE_LA_NY_END
      ? 1
      : (frame - SCENE.LINE_LA_NY_START) / (SCENE.LINE_LA_NY_END - SCENE.LINE_LA_NY_START);

  const lineNY_BD_progress =
    frame < SCENE.LINE_NY_BD_START
      ? 0
      : frame > SCENE.LINE_NY_BD_END
      ? 1
      : (frame - SCENE.LINE_NY_BD_START) / (SCENE.LINE_NY_BD_END - SCENE.LINE_NY_BD_START);

  // ---- BD PLACES CARD PROGRESS ----
  const bdPlacesProgress =
    frame < SCENE.BD_PLACES_START
      ? 0
      : frame > SCENE.BD_PLACES_END
      ? 1
      : (frame - SCENE.BD_PLACES_START) / (SCENE.BD_PLACES_END - SCENE.BD_PLACES_START);

  // ---- HUD ----
  const showHUD_LA_NY = frame >= SCENE.LINE_LA_NY_START && frame < SCENE.NY_PAUSE_END;
  const showHUD_NY_BD = frame >= SCENE.LINE_NY_BD_START && frame < SCENE.BD_ARRIVE;

  // ---- TITLE ----
  const showLATitle = frame < SCENE.LA_ZOOM_OUT_END;
  const showBDTitle = frame >= SCENE.BD_ARRIVE;

  const laPos = latLngToXY(LOCATIONS.LA.lat, LOCATIONS.LA.lng, width, height, centerLat, centerLng, mapScale);
  const nyPos = latLngToXY(LOCATIONS.NY.lat, LOCATIONS.NY.lng, width, height, centerLat, centerLng, mapScale);
  const bdPos = latLngToXY(LOCATIONS.BD.lat, LOCATIONS.BD.lng, width, height, centerLat, centerLng, mapScale);

  // Pulse animations
  const pulseLA = frame < SCENE.LINE_LA_NY_END;
  const pulseNY = frame >= SCENE.NY_PAUSE && frame < SCENE.LINE_NY_BD_END;
  const pulseBD = frame >= SCENE.BD_ARRIVE;

  return (
    <AbsoluteFill style={{ background: "#0A1628", overflow: "hidden" }}>
      {/* ---- SVG MAP LAYER ---- */}
      <svg
        width={width}
        height={height}
        style={{ position: "absolute", top: 0, left: 0 }}
      >
        {/* Ocean background */}
        <rect width={width} height={height} fill="#0D2137" />

        {/* Grid */}
        <GridLines
          width={width}
          height={height}
          centerLat={centerLat}
          centerLng={centerLng}
          scale={mapScale}
        />

        {/* Continents */}
        <WorldMapSVG
          centerLat={centerLat}
          centerLng={centerLng}
          scale={mapScale}
          width={width}
          height={height}
        />

        {/* Flight line: LA → NY */}
        {lineLA_NY_progress > 0 && (
          <FlightLine
            fromLat={LOCATIONS.LA.lat}
            fromLng={LOCATIONS.LA.lng}
            toLat={LOCATIONS.NY.lat}
            toLng={LOCATIONS.NY.lng}
            progress={lineLA_NY_progress}
            centerLat={centerLat}
            centerLng={centerLng}
            scale={mapScale}
            width={width}
            height={height}
            color="#4ECDC4"
          />
        )}

        {/* Flight line: NY → BD */}
        {lineNY_BD_progress > 0 && (
          <FlightLine
            fromLat={LOCATIONS.NY.lat}
            fromLng={LOCATIONS.NY.lng}
            toLat={LOCATIONS.BD.lat}
            toLng={LOCATIONS.BD.lng}
            progress={lineNY_BD_progress}
            centerLat={centerLat}
            centerLng={centerLng}
            scale={mapScale}
            width={width}
            height={height}
            color="#45B7D1"
          />
        )}

        {/* Location Pins */}
        <LocationPin
          x={laPos.x}
          y={laPos.y}
          name="Los Angeles"
          color={LOCATIONS.LA.color}
          pulse={pulseLA}
          showLabel
        />

        {lineLA_NY_progress > 0.9 && (
          <LocationPin
            x={nyPos.x}
            y={nyPos.y}
            name="New York"
            color={LOCATIONS.NY.color}
            pulse={pulseNY}
            showLabel
          />
        )}

        {lineNY_BD_progress > 0.9 && (
          <LocationPin
            x={bdPos.x}
            y={bdPos.y}
            name="Dhaka"
            color={LOCATIONS.BD.color}
            pulse={pulseBD}
            showLabel
          />
        )}
      </svg>

      {/* ---- TITLE OVERLAYS ---- */}
      {showLATitle && (
        <TitleOverlay
          title="🌎 LOS ANGELES"
          subtitle="Starting our world journey..."
          opacity={interpolate(frame, [0, 10, 50, 60], [0, 1, 1, 0])}
        />
      )}

      {frame >= SCENE.NY_PAUSE && frame < SCENE.NY_PAUSE_END + 30 && (
        <TitleOverlay
          title="🗽 NEW YORK CITY"
          subtitle="First stop on our journey"
          opacity={interpolate(frame, [SCENE.NY_PAUSE, SCENE.NY_PAUSE + 10, SCENE.NY_PAUSE_END, SCENE.NY_PAUSE_END + 20], [0, 1, 1, 0])}
        />
      )}

      {showBDTitle && frame < SCENE.BD_PLACES_START && (
        <TitleOverlay
          title="🇧🇩 BANGLADESH"
          subtitle="Land of rivers and beauty"
          opacity={interpolate(
            frame,
            [SCENE.BD_ARRIVE, SCENE.BD_ARRIVE + 15, SCENE.BD_PLACES_START - 15, SCENE.BD_PLACES_START],
            [0, 1, 1, 0]
          )}
        />
      )}

      {/* ---- BANGLADESH PLACES TITLE ---- */}
      {frame >= SCENE.BD_PLACES_START && (
        <div
          style={{
            position: "absolute",
            top: 40,
            left: "50%",
            transform: "translateX(-50%)",
            textAlign: "center",
            opacity: interpolate(frame, [SCENE.BD_PLACES_START, SCENE.BD_PLACES_START + 20], [0, 1]),
          }}
        >
          <div
            style={{
              color: "#45B7D1",
              fontSize: 13,
              fontFamily: "Arial, sans-serif",
              letterSpacing: 4,
              textTransform: "uppercase",
              marginBottom: 6,
            }}
          >
            Discover Bangladesh
          </div>
          <div
            style={{
              color: "white",
              fontSize: 26,
              fontWeight: "bold",
              fontFamily: "Arial, sans-serif",
              textShadow: "0 2px 20px rgba(0,0,0,0.8)",
              letterSpacing: 2,
            }}
          >
            ✨ Top Destinations
          </div>
        </div>
      )}

      {/* ---- 3D CARDS FOR BD PLACES ---- */}
      {frame >= SCENE.BD_PLACES_START && (
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {BANGLADESH_PLACES.map((place, i) => (
            <Card3D
              key={place.name}
              place={place}
              index={i}
              progress={bdPlacesProgress}
              totalCards={BANGLADESH_PLACES.length}
            />
          ))}
        </div>
      )}

      {/* ---- HUD FLIGHT BAR ---- */}
      {showHUD_LA_NY && (
        <HUD
          from="Los Angeles"
          to="New York"
          progress={lineLA_NY_progress}
        />
      )}
      {showHUD_NY_BD && (
        <HUD
          from="New York"
          to="Dhaka, Bangladesh"
          progress={lineNY_BD_progress}
        />
      )}

      {/* ---- CORNER LOGO ---- */}
      <div
        style={{
          position: "absolute",
          top: 20,
          right: 20,
          color: "rgba(255,255,255,0.3)",
          fontSize: 11,
          fontFamily: "Arial, sans-serif",
          letterSpacing: 2,
        }}
      >
        WORLD JOURNEY
      </div>

      {/* ---- VIGNETTE ---- */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(ellipse at center, transparent 50%, rgba(0,0,0,0.6) 100%)",
          pointerEvents: "none",
        }}
      />
    </AbsoluteFill>
  );
};

// ============================================================
// REMOTION COMPOSITION REGISTRATION
// ============================================================
import { Composition } from "remotion";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="MapAnimation"
        component={MapAnimation}
        durationInFrames={SCENE.TOTAL}
        fps={30}
        width={1280}
        height={720}
      />
    </>
  );
};

export default MapAnimation;
