import {
  AbsoluteFill,
  Easing,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import type { SceneProps } from "../types";

/**
 * Finitions discrètes : vignettage, grain animé et léger halo doré.
 * Elles donnent une texture de film sans jamais masquer l'image.
 */
export const Overlays: React.FC<{
  accent: string;
  level?: "full" | "lite" | "none";
  strength?: number;
}> = ({ accent, level = "full", strength = 1 }) => {
  const frame = useCurrentFrame();
  const grainX = (frame * 37) % 128;
  const grainY = (frame * 61) % 128;

  if (level === "none") {
    return null;
  }

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {/* Vignettage : un simple dégradé, bon marché à composer. */}
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(115% 85% at 50% 42%, rgba(0,0,0,0) 52%, rgba(0,0,0,0.34) 100%)",
          opacity: 0.9 * strength,
        }}
      />
      {level === "full" ? (
        <>
          <AbsoluteFill
            style={{
              background: `linear-gradient(200deg, ${accent}0F 0%, rgba(0,0,0,0) 42%)`,
              mixBlendMode: "screen",
              opacity: 0.5 * strength,
            }}
          />
          {/*
            Le grain est la seule couche coûteuse : un mélange "overlay" sur
            toute l'image, recalculé à chaque image. En mode léger on s'en
            passe, la vidéo reste propre et le rendu devient 2 à 3 fois plus
            rapide sur une machine sans GPU.
          */}
          <AbsoluteFill
            style={{
              opacity: 0.055 * strength,
              mixBlendMode: "overlay",
              transform: `translate(${-grainX}px, ${-grainY}px)`,
              backgroundImage: `url("${staticFile("textures/grain.png")}")`,
              backgroundRepeat: "repeat",
              backgroundSize: "256px 256px",
              width: "140%",
              height: "140%",
              left: "-20%",
              top: "-20%",
            }}
          />
        </>
      ) : null}
    </AbsoluteFill>
  );
};

/**
 * Barre de progression globale (haut de l'écran), commune à toute la vidéo :
 * repère de rétention des vidéos créateurs.
 */
export const GlobalProgress: React.FC<{
  accent: string;
  accent2: string;
  totalFrames: number;
}> = ({ accent, accent2, totalFrames }) => {
  const frame = useCurrentFrame();
  const { width } = useVideoConfig();
  const p = Math.max(0, Math.min(1, totalFrames > 0 ? frame / totalFrames : 0));
  const h = Math.max(4, Math.round(width * 0.009));
  return (
    <AbsoluteFill style={{ pointerEvents: "none", zIndex: 80 }}>
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: h,
          background: "rgba(255,255,255,0.16)",
        }}
      />
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          height: h,
          width: `${p * 100}%`,
          background: `linear-gradient(90deg, ${accent}, ${accent2})`,
          boxShadow: `0 0 16px ${accent}AA`,
        }}
      />
    </AbsoluteFill>
  );
};

/** Filigrane de marque (haut gauche), façon vidéos modèles. */
export const BrandWatermark: React.FC<{
  brand: string;
  accent: string;
  hideAtFrame?: number;
}> = ({ brand, accent, hideAtFrame }) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const appear = interpolate(frame, [4, Math.round(fps * 0.5)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
  const fadeOut =
    hideAtFrame === undefined
      ? 1
      : interpolate(frame, [hideAtFrame - 8, hideAtFrame], [1, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
  const opacity = appear * fadeOut;
  if (opacity <= 0.001) {
    return null;
  }
  const fontSize = Math.round(width * 0.022);
  return (
    <AbsoluteFill style={{ pointerEvents: "none", zIndex: 81 }}>
      <div
        style={{
          position: "absolute",
          top: Math.round(height * 0.032),
          left: Math.round(width * 0.045),
          display: "flex",
          alignItems: "center",
          gap: Math.round(width * 0.014),
          padding: `${Math.round(width * 0.01)}px ${Math.round(width * 0.024)}px`,
          borderRadius: 999,
          background: "rgba(6, 10, 20, 0.55)",
          border: `1.5px solid ${accent}66`,
          boxShadow: `0 6px 20px rgba(0,0,0,0.35)`,
          backdropFilter: "blur(8px)",
          opacity: opacity * 0.92,
        }}
      >
        <div
          style={{
            width: Math.round(width * 0.014),
            height: Math.round(width * 0.014),
            borderRadius: "50%",
            background: accent,
            boxShadow: `0 0 10px ${accent}`,
          }}
        />
        <div
          style={{
            fontFamily: '"DGC Sans", sans-serif',
            fontWeight: 800,
            fontSize,
            letterSpacing: fontSize * 0.12,
            color: "#FFFFFF",
            lineHeight: 1,
            whiteSpace: "nowrap",
          }}
        >
          {brand.toUpperCase()}
        </div>
      </div>
    </AbsoluteFill>
  );
};

const SECTION_STEPS: Record<string, { n: number; label: string }> = {
  context: { n: 1, label: "LE CONTEXTE" },
  development: { n: 2, label: "LE DÉVELOPPEMENT" },
  analysis: { n: 3, label: "L'ANALYSE" },
  conclusion: { n: 4, label: "CONCLUSION" },
};

/**
 * Badge d'étape persistant (haut droite) : pastille numérotée + nom du
 * chapitre, comme les « step badges » des vidéos modèles.
 */
export const StepBadge: React.FC<{
  scenes: SceneProps[];
  accent: string;
  accent2: string;
}> = ({ scenes, accent, accent2 }) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  let current: SceneProps | null = null;
  for (const scene of scenes) {
    if (scene.fromFrame <= frame) {
      current = scene;
    }
  }
  if (!current || current.kind === "outro") {
    return null;
  }
  const step = SECTION_STEPS[(current.section || "").toLowerCase()];
  if (!step) {
    return null;
  }
  const local = frame - current.fromFrame;
  const enter = interpolate(local, [0, Math.round(fps * 0.32)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.back(1.5)),
  });
  const opacity = interpolate(local, [0, Math.round(fps * 0.18)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const circle = Math.round(width * 0.054);
  const fontSize = Math.round(width * 0.023);
  return (
    <AbsoluteFill style={{ pointerEvents: "none", zIndex: 81 }}>
      <div
        style={{
          position: "absolute",
          top: Math.round(height * 0.032),
          right: Math.round(width * 0.045),
          display: "flex",
          alignItems: "center",
          gap: Math.round(width * 0.014),
          padding: `${Math.round(width * 0.008)}px ${Math.round(width * 0.024)}px ${Math.round(width * 0.008)}px ${Math.round(width * 0.008)}px`,
          borderRadius: 999,
          background: "rgba(6, 10, 20, 0.58)",
          border: "1.5px solid rgba(255,255,255,0.18)",
          backdropFilter: "blur(8px)",
          boxShadow: "0 6px 20px rgba(0,0,0,0.35)",
          opacity,
          transform: `scale(${0.86 + 0.14 * enter})`,
          transformOrigin: "right top",
        }}
      >
        <div
          style={{
            width: circle,
            height: circle,
            borderRadius: "50%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: `linear-gradient(135deg, ${accent}, ${accent2})`,
            color: "#05070D",
            fontFamily: '"DGC Sans", sans-serif',
            fontWeight: 800,
            fontSize: Math.round(width * 0.026),
            boxShadow: `0 0 14px ${accent}88`,
          }}
        >
          {step.n}
        </div>
        <div
          style={{
            fontFamily: '"DGC Sans", sans-serif',
            fontWeight: 800,
            fontSize,
            letterSpacing: fontSize * 0.08,
            color: "#FFFFFF",
            whiteSpace: "nowrap",
            lineHeight: 1,
          }}
        >
          {step.label}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** Fondu au noir de fin, calé sur la durée réelle de la composition. */
export const EndFade: React.FC<{ frames: number }> = ({ frames }) => {
  const frame = useCurrentFrame();
  const { durationInFrames, fps } = useVideoConfig();
  const start = Math.max(0, durationInFrames - Math.max(1, Math.round(frames * fps)));
  const opacity = interpolate(frame, [start, durationInFrames - 1], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return <AbsoluteFill style={{ backgroundColor: "#000", opacity }} />;
};
