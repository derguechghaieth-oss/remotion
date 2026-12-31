import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import type { SceneProps } from "../types";

export const Timeline: React.FC<{
  scenes: SceneProps[];
  accent: string;
  accent2: string;
  totalFrames: number;
}> = ({ scenes, accent, accent2, totalFrames }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();

  const videoScenes = scenes.filter((s) => s.kind !== "outro");
  const barHeight = Math.max(3, Math.round(height * 0.006));
  const dotSize = Math.max(8, Math.round(width * 0.012));

  return (
    <AbsoluteFill style={{ pointerEvents: "none", zIndex: 70 }}>
      {/* Barre horizontale en bas */}
      <div
        style={{
          position: "absolute",
          bottom: Math.round(height * 0.045),
          left: Math.round(width * 0.06),
          right: Math.round(width * 0.06),
          height: barHeight,
          background: "rgba(255,255,255,0.18)",
          borderRadius: barHeight,
          overflow: "hidden",
        }}
      >
        {/* Progression globale */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            height: "100%",
            width: `${Math.min(100, (frame / Math.max(1, totalFrames)) * 100)}%`,
            background: `linear-gradient(90deg, ${accent}, ${accent2})`,
            borderRadius: barHeight,
            boxShadow: `0 0 8px ${accent}88`,
          }}
        />
      </div>

      {/* Segments de scènes */}
      {videoScenes.map((scene, i) => {
        const startPct = (scene.fromFrame / Math.max(1, totalFrames)) * 100;
        const widthPct =
          (scene.durationInFrames / Math.max(1, totalFrames)) * 100;
        const isActive =
          frame >= scene.fromFrame &&
          frame < scene.fromFrame + scene.durationInFrames;
        const isPast = frame >= scene.fromFrame + scene.durationInFrames;

        return (
          <div
            key={`tl-${i}`}
            style={{
              position: "absolute",
              bottom: Math.round(height * 0.045) + barHeight + 6,
              left: `${startPct}%`,
              width: `${widthPct}%`,
              display: "flex",
              justifyContent: "center",
              pointerEvents: "none",
            }}
          >
            <div
              style={{
                width: dotSize,
                height: dotSize,
                borderRadius: "50%",
                background: isActive
                  ? accent
                  : isPast
                    ? `${accent}88`
                    : "rgba(255,255,255,0.35)",
                boxShadow: isActive ? `0 0 12px ${accent}` : "none",
                transform: isActive ? "scale(1.3)" : "scale(1)",
                transition: "all 0.2s",
              }}
            />
            {isActive && scene.title ? (
              <div
                style={{
                  position: "absolute",
                  bottom: dotSize + 4,
                  left: "50%",
                  transform: "translateX(-50%)",
                  whiteSpace: "nowrap",
                  fontFamily: '"DGC Sans", sans-serif',
                  fontSize: Math.round(width * 0.018),
                  fontWeight: 700,
                  color: "#FFFFFF",
                  textShadow: "0 2px 8px rgba(0,0,0,0.8)",
                  opacity: 0.9,
                }}
              >
                {scene.title}
              </div>
            ) : null}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
