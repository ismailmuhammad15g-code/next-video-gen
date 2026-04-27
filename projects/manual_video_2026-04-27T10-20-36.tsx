import { useEffect, useRef, useState } from "react";
import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
  Sequence,
  spring,
} from "remotion";

// Map component using canvas-based rendering
const MapVisualization: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Coordinates (normalized 0-1 for world map)
  const LA = { x: 0.115, y: 0.42, name: "Los Angeles" };
  const NY = { x: 0.205, y: 0.37, name: "New York" };
  const BD = { x: 0.645, y: 0.435, name: "Cox's Bazar, Bangladesh" };

  // Phase timing (in frames)
  const ZOOM_OUT_START = 0;
  const ZOOM_OUT_END = 90;
  const LA_NY_ANIM_START = 90;
  const LA_NY_ANIM_END = 180;
  const NY_BD_ANIM_START = 180;
  const NY_BD_ANIM_END = 300;
  const BD_3D_START = 300;

  const totalFrames = durationInFrames;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;

    ctx.clearRect(0, 0, W, H);

    // Calculate zoom and pan based on frame
    let zoom = 1;
    let panX = 0;
    let panY = 0;

    const toCanvasX = (nx: number) => nx * W;
    const toCanvasY = (ny: number) => ny * H;

    const laCanvasX = toCanvasX(LA.x);
    const laCanvasY = toCanvasY(LA.y);
    const nyCanvasX = toCanvasX(NY.x);
    const nyCanvasY = toCanvasY(NY.y);
    const bdCanvasX = toCanvasX(BD.x);
    const bdCanvasY = toCanvasY(BD.y);

    // Phase 1: Zoom out from LA
    if (frame < ZOOM_OUT_END) {
      const progress = interpolate(frame, [ZOOM_OUT_START, ZOOM_OUT_END], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
      zoom = interpolate(progress, [0, 1], [4, 1]);
      panX = interpolate(progress, [0, 1], [laCanvasX * (1 - 4) * 0.5, 0]);
      panY = interpolate(progress, [0, 1], [laCanvasY * (1 - 4) * 0.5, 0]);
    }

    // Phase 2: Camera follows LA to NY line
    if (frame >= LA_NY_ANIM_START && frame < NY_BD_ANIM_START) {
      const progress = interpolate(frame, [LA_NY_ANIM_START, LA_NY_ANIM_END], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
      const midX = interpolate(progress, [0, 1], [laCanvasX, (laCanvasX + nyCanvasX) / 2]);
      const midY = interpolate(progress, [0, 1], [laCanvasY, (laCanvasY + nyCanvasY) / 2]);
      zoom = 2.5;
      panX = W / 2 - midX * zoom;
      panY = H / 2 - midY * zoom;
    }

    // Phase 3: Camera follows NY to Bangladesh
    if (frame >= NY_BD_ANIM_START && frame < BD_3D_START) {
      const progress = interpolate(frame, [NY_BD_ANIM_START, NY_BD_ANIM_END], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
      const currentX = interpolate(progress, [0, 1], [nyCanvasX, bdCanvasX]);
      const currentY = interpolate(progress, [0, 1], [nyCanvasY, bdCanvasY]);
      zoom = interpolate(progress, [0, 0.5, 1], [2.5, 1.5, 3]);
      panX = W / 2 - currentX * zoom;
      panY = H / 2 - currentY * zoom;
    }

    // Phase 4: Zoom into Bangladesh
    if (frame >= BD_3D_START) {
      const progress = interpolate(frame, [BD_3D_START, totalFrames], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
      zoom = interpolate(progress, [0, 1], [3, 5]);
      panX = W / 2 - bdCanvasX * zoom;
      panY = H / 2 - bdCanvasY * zoom;
    }

    // Apply transform
    ctx.save();
    ctx.translate(panX, panY);
    ctx.scale(zoom, zoom);

    // Draw world map background
    const gradient = ctx.createLinearGradient(0, 0, 0, H);
    gradient.addColorStop(0, "#1a1a2e");
    gradient.addColorStop(1, "#16213e");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, W, H);

    // Draw ocean
    ctx.fillStyle = "#0f3460";
    ctx.fillRect(0, 0, W, H);

    // Draw simplified continents
    drawContinents(ctx, W, H);

    // Draw route lines
    const laX = toCanvasX(LA.x);
    const laY = toCanvasY(LA.y);
    const nyX = toCanvasX(NY.x);
    const nyY = toCanvasY(NY.y);
    const bdX = toCanvasX(BD.x);
    const bdY = toCanvasY(BD.y);

    // LA to NY line animation
    if (frame >= LA_NY_ANIM_START) {
      const lineProgress = interpolate(frame, [LA_NY_ANIM_START, LA_NY_ANIM_END], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
      drawAnimatedLine(ctx, laX, laY, nyX, nyY, lineProgress, "#00ff88");
    }

    // NY to BD line animation
    if (frame >= NY_BD_ANIM_START) {
      const lineProgress = interpolate(frame, [NY_BD_ANIM_START, NY_BD_ANIM_END], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
      drawAnimatedLine(ctx, nyX, nyY, bdX, bdY, lineProgress, "#ff6b35");
    }

    // Draw city markers
    drawCityMarker(ctx, laX, laY, "#00ff88", LA.name, frame >= 0);
    drawCityMarker(ctx, nyX, nyY, "#00aaff", NY.name, frame >= LA_NY_ANIM_END);
    drawCityMarker(ctx, bdX, bdY, "#ff6b35", BD.name, frame >= NY_BD_ANIM_END);

    ctx.restore();
  }, [frame]);

  const drawContinents = (ctx: CanvasRenderingContext2D, W: number, H: number) => {
    ctx.fillStyle = "#2d5a27";
    ctx.strokeStyle = "#3d7a37";
    ctx.lineWidth = 0.5;

    // North America
    ctx.beginPath();
    ctx.moveTo(W * 0.05, H * 0.2);
    ctx.lineTo(W * 0.08, H * 0.15);
    ctx.lineTo(W * 0.15, H * 0.12);
    ctx.lineTo(W * 0.22, H * 0.18);
    ctx.lineTo(W * 0.25, H * 0.28);
    ctx.lineTo(W * 0.22, H * 0.35);
    ctx.lineTo(W * 0.18, H * 0.42);
    ctx.lineTo(W * 0.15, H * 0.55);
    ctx.lineTo(W * 0.12, H * 0.52);
    ctx.lineTo(W * 0.1, H * 0.45);
    ctx.lineTo(W * 0.07, H * 0.38);
    ctx.lineTo(W * 0.05, H * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // South America
    ctx.beginPath();
    ctx.moveTo(W * 0.18, H * 0.55);
    ctx.lineTo(W * 0.22, H * 0.52);
    ctx.lineTo(W * 0.25, H * 0.58);
    ctx.lineTo(W * 0.24, H * 0.68);
    ctx.lineTo(W * 0.22, H * 0.75);
    ctx.lineTo(W * 0.19, H * 0.82);
    ctx.lineTo(W * 0.17, H * 0.78);
    ctx.lineTo(W * 0.16, H * 0.68);
    ctx.lineTo(W * 0.17, H * 0.6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Europe
    ctx.beginPath();
    ctx.moveTo(W * 0.42, H * 0.15);
    ctx.lineTo(W * 0.48, H * 0.12);
    ctx.lineTo(W * 0.52, H * 0.15);
    ctx.lineTo(W * 0.5, H * 0.22);
    ctx.lineTo(W * 0.46, H * 0.28);
    ctx.lineTo(W * 0.42, H * 0.25);
    ctx.lineTo(W * 0.4, H * 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Africa
    ctx.beginPath();
    ctx.moveTo(W * 0.42, H * 0.3);
    ctx.lineTo(W * 0.48, H * 0.28);
    ctx.lineTo(W * 0.55, H * 0.32);
    ctx.lineTo(W * 0.56, H * 0.45);
    ctx.lineTo(W * 0.54, H * 0.58);
    ctx.lineTo(W * 0.5, H * 0.68);
    ctx.lineTo(W * 0.47, H * 0.72);
    ctx.lineTo(W * 0.44, H * 0.65);
    ctx.lineTo(W * 0.42, H * 0.52);
    ctx.lineTo(W * 0.41, H * 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Asia
    ctx.beginPath();
    ctx.moveTo(W * 0.52, H * 0.15);
    ctx.lineTo(W * 0.65, H * 0.1);
    ctx.lineTo(W * 0.78, H * 0.12);
    ctx.lineTo(W * 0.85, H * 0.18);
    ctx.lineTo(W * 0.88, H * 0.28);
    ctx.lineTo(W * 0.82, H * 0.38);
    ctx.lineTo(W * 0.75, H * 0.42);
    ctx.lineTo(W * 0.68, H * 0.45);
    ctx.lineTo(W * 0.62, H * 0.48);
    ctx.lineTo(W * 0.58, H * 0.42);
    ctx.lineTo(W * 0.55, H * 0.35);
    ctx.lineTo(W * 0.52, H * 0.28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Australia
    ctx.beginPath();
    ctx.moveTo(W * 0.72, H * 0.58);
    ctx.lineTo(W * 0.8, H * 0.55);
    ctx.lineTo(W * 0.85, H * 0.6);
    ctx.lineTo(W * 0.84, H * 0.7);
    ctx.lineTo(W * 0.78, H * 0.75);
    ctx.lineTo(W * 0.72, H * 0.72);
    ctx.lineTo(W * 0.7, H * 0.65);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  };

  const drawAnimatedLine = (
    ctx: CanvasRenderingContext2D,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    progress: number,
    color: string
  ) => {
    const currentX = interpolate(progress, [0, 1], [x1, x2]);
    const currentY = interpolate(progress, [0, 1], [y1, y2]);

    // Glow effect
    ctx.shadowBlur = 10;
    ctx.shadowColor = color;

    // Draw line
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(currentX, currentY);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 3]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw moving dot
    ctx.beginPath();
    ctx.arc(currentX, currentY, 4, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();

    ctx.shadowBlur = 0;
  };

  const drawCityMarker = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    color: string,
    name: string,
    visible: boolean
  ) => {
    if (!visible) return;

    ctx.shadowBlur = 15;
    ctx.shadowColor = color;

    // Outer ring
    ctx.beginPath();
    ctx.arc(x, y, 8, 0, Math.PI * 2);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Inner dot
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();

    ctx.shadowBlur = 0;

    // Label
    ctx.font = "bold 8px Arial";
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.fillText(name, x, y - 12);
  };

  return (
    <canvas
      ref={canvasRef}
      width={1920}
      height={1080}
      style={{ width: "100%", height: "100%" }}
    />
  );
};

// 3D Bangladesh Cox's Bazar visualization
const Bangladesh3D: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const rotateY = interpolate(frame, [0, 150], [0, 360], {
    extrapolateRight: "clamp",
  });

  const scaleIn = spring({
    fps,
    frame,
    config: { damping: 12, stiffness: 100, mass: 0.8 },
    from: 0,
    to: 1,
  });

  const infoOpacity = interpolate(frame, [30, 60], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill
      style={{
        background: "linear-gradient(135deg, #0f0c29, #302b63, #24243e)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexDirection: "column",
      }}
    >
      {/* Title */}
      <div
        style={{
          position: "absolute",
          top: 40,
          color: "#ff6b35",
          fontSize: 48,
          fontWeight: "bold",
          fontFamily: "Arial",
          textShadow: "0 0 20px #ff6b35",
          opacity: infoOpacity,
        }}
      >
        🇧🇩 Cox's Bazar, Bangladesh
      </div>

      {/* 3D Beach Scene */}
      <div
        style={{
          transform: `scale(${scaleIn})`,
          perspective: "1000px",
          width: 600,
          height: 400,
        }}
      >
        <div
          style={{
            width: "100%",
            height: "100%",
            transformStyle: "preserve-3d",
            transform: `rotateY(${rotateY}deg)`,
            position: "relative",
          }}
        >
          {/* Front face - Beach */}
          <div
            style={{
              position: "absolute",
              width: "100%",
              height: "100%",
              backfaceVisibility: "hidden",
              background: "linear-gradient(180deg, #87CEEB 0%, #87CEEB 50%, #F4A460 50%, #DEB887 100%)",
              borderRadius: 20,
              border: "2px solid #ff6b35",
              boxShadow: "0 0 40px rgba(255, 107, 53, 0.5)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "flex-end",
              overflow: "hidden",
            }}
          >
            {/* Ocean waves */}
            <div
              style={{
                position: "absolute",
                top: "45%",
                width: "100%",
                height: "15%",
                background: "linear-gradient(180deg, #006994, #0099CC)",
                opacity: 0.8,
                borderRadius: "50% 50% 0 0 / 20px",
              }}
            />
            {/* Sun */}
            <div
              style={{
                position: "absolute",
                top: 30,
                right: 60,
                width: 80,
                height: 80,
                borderRadius: "50%",
                background: "radial-gradient(circle, #FFD700, #FF8C00)",
                boxShadow: "0 0 30px #FFD700",
              }}
            />
            {/* Palm trees */}
            <div style={{ position: "absolute", bottom: "35%", left: 60, fontSize: 60 }}>🌴</div>
            <div style={{ position: "absolute", bottom: "35%", right: 60, fontSize: 50 }}>🌴</div>
            {/* Label */}
            <div
              style={{
                position: "absolute",
                bottom: 20,
                color: "#fff",
                fontFamily: "Arial",
                fontWeight: "bold",
                fontSize: 20,
                textShadow: "1px 1px 3px #000",
              }}
            >
              World's Longest Natural Sea Beach 🏖️
            </div>
          </div>

          {/* Back face - Info card */}
          <div
            style={{
              position: "absolute",
              width: "100%",
              height: "100%",
              backfaceVisibility: "hidden",
              transform: "rotateY(180deg)",
              background: "linear-gradient(135deg, #1a1a2e, #16213e)",
              borderRadius: 20,
              border: "2px solid #ff6b35",
              boxShadow: "0 0 40px rgba(255, 107, 53, 0.5)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              padding: 40,
            }}
          >
            <div style={{ color: "#ff6b35", fontSize: 36, fontWeight: "bold", fontFamily: "Arial" }}>
              📊 Cox's Bazar Facts
            </div>
            {[
              "🌊 Length: 120 km",
              "🌡️ Avg Temp: 26°C",
              "🏨 1000+ Hotels",
              "👥 2M+ Annual Visitors",
              "🦐 Famous for Seafood",
            ].map((fact, i) => (
              <div
                key={i}
                style={{
                  color: "#ffffff",
                  fontSize: 20,
                  fontFamily: "Arial",
                  marginTop: 15,
                  opacity: interpolate(frame, [i * 10, i * 10 + 20], [0, 1], {
                    extrapolateLeft: "clamp",
                    extrapolateRight: "clamp",
                  }),
                }}
              >
                {fact}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Info cards */}
      <div
        style={{
          display: "flex",
          gap: 30,
          marginTop: 40,
          opacity: infoOpacity,
        }}
      >
        {[
          { icon: "🏖️", title: "Cox's Bazar Beach", desc: "120km stretch" },
          { icon: "🌿", title: "Sundarbans Forest", desc: "UNESCO Heritage" },
          { icon: "🕌", title: "Star Mosque", desc: "Dhaka landmark" },
        ].map((item, i) => (
          <div
            key={i}
            style={{
              background: "rgba(255, 107, 53, 0.1)",
              border: "1px solid rgba(255, 107, 53, 0.5)",
              borderRadius: 12,
              padding: "20px 30px",
              textAlign: "center",
              color: "#fff",
              fontFamily: "Arial",
              transform: `translateY(${interpolate(
                frame,
                [20 + i * 10, 50 + i * 10],
                [20, 0],
                { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
              )}px)`,
            }}
          >
            <div style={{ fontSize: 36 }}>{item.icon}</div>
            <div style={{ fontWeight: "bold", fontSize: 16, marginTop: 8 }}>{item.title}</div>
            <div style={{ fontSize: 13, opacity: 0.8, marginTop: 4 }}>{item.desc}</div>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

// HUD Overlay
const HUDOverlay: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();

  const ZOOM_OUT_END = 90;
  const LA_NY_ANIM_END = 180;
  const NY_BD_ANIM_END = 300;
  const BD_3D_START = 300;

  let phase = "Zooming out from Los Angeles...";
  if (frame >= ZOOM_OUT_END && frame < LA_NY_ANIM_END) phase = "Traveling: LA → New York";
  else if (frame >= LA_NY_ANIM_END && frame < NY_BD_ANIM_END) phase = "Traveling: New York → Bangladesh";
  else if (frame >= BD_3D_START) phase = "Arrived: Cox's Bazar, Bangladesh 🇧🇩";

  const progress = interpolate(frame, [0, durationInFrames], [0, 100]);

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {/* Top bar */}
      <div
        style={{
          position: "absolute",
          top: 20,
          left: 20,
          right: 20,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <div
          style={{
            background: "rgba(0,0,0,0.7)",
            border: "1px solid rgba(255,255,255,0.2)",
            borderRadius: 8,
            padding: "8px 16px",
            color: "#00ff88",
            fontFamily: "monospace",
            fontSize: 14,
            backdropFilter: "blur(10px)",
          }}
        >
          🌍 WORLD JOURNEY MAP
        </div>
        <div
          style={{
            background: "rgba(0,0,0,0.7)",
            border: "1px solid rgba(255,255,255,0.2)",
            borderRadius: 8,
            padding: "8px 16px",
            color: "#ffffff",
            fontFamily: "monospace",
            fontSize: 14,
          }}
        >
          {phase}
        </div>
      </div>

      {/* Progress bar */}
      <div
        style={{
          position: "absolute",
          bottom: 20,
          left: 20,
          right: 20,
          height: 4,
          background: "rgba(255,255,255,0.2)",
          borderRadius: 2,
        }}
      >
        <div
          style={{
            width: `${progress}%`,
            height: "100%",
            background: "linear-gradient(90deg, #00ff88, #ff6b35)",
            borderRadius: 2,
            boxShadow: "0 0 10px rgba(0, 255, 136, 0.5)",
          }}
        />
      </div>

      {/* Route indicators */}
      <div
        style={{
          position: "absolute",
          bottom: 40,
          left: "50%",
          transform: "translateX(-50%)",
          display: "flex",
          gap: 20,
          alignItems: "center",
        }}
      >
        {[
          { city: "Los Angeles", color: "#00ff88", frame: 0 },
          { city: "→", color: "#ffffff", frame: 90 },
          { city: "New York", color: "#00aaff", frame: 90 },
          { city: "→", color: "#ffffff", frame: 180 },
          { city: "Bangladesh", color: "#ff6b35", frame: 180 },
        ].map((item, i) => (
          <div
            key={i}
            style={{
              color: item.color,
              fontFamily: "Arial",
              fontSize: 13,
              fontWeight: "bold",
              opacity: frame >= item.frame ? 1 : 0.3,
              textShadow: frame >= item.frame ? `0 0 10px ${item.color}` : "none",
              transition: "all 0.3s",
            }}
          >
            {item.city}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

// Main Composition
export const WorldJourneyComposition: React.FC = () => {
  const frame = useCurrentFrame();
  const BD_3D_START = 300;

  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {/* Map phase */}
      <Sequence from={0} durationInFrames={BD_3D_START}>
        <AbsoluteFill>
          <MapVisualization />
          <HUDOverlay />
        </AbsoluteFill>
      </Sequence>

      {/* Bangladesh 3D phase */}
      <Sequence from={BD_3D_START}>
        <Bangladesh3D />
      </Sequence>
    </AbsoluteFill>
  );
};

// Register composition - this is the default export for Remotion
import { registerRoot, Composition } from "remotion";

const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="WorldJourney"
        component={WorldJourneyComposition}
        durationInFrames={450}
        fps={30}
        width={1920}
        height={1080}
      />
    </>
  );
};

registerRoot(RemotionRoot);

export default RemotionRoot;
