import {
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import type { SceneProps, StyleProps } from "../types";

/**
 * Bandeau d'information type JT (référence TF1) :
 *  - pastille avec le kicker (ex. "RAPPORT SPÉCIAL")
 *  - titre en gras
 *  - sous-titre fin
 *  - barre d'accent qui se déploie
 * Placé en bas à gauche, au-dessus de la zone des sous-titres.
 */
export const NewsLowerThird: React.FC<{
  scene: SceneProps;
  style: StyleProps;
}> = ({ scene, style }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();

  const kicker = (scene.kicker || "").trim();
  const title = (scene.title || "").trim();
  const subtitle = (scene.subtitle || "").trim();
  if (!title && !subtitle) {
    return null;
  }

  const enter = spring({
    frame,
    fps,
    config: { damping: 200, mass: 0.6, stiffness: 130 },
    durationInFrames: Math.min(Math.round(fps * 0.7), Math.floor(scene.durationInFrames * 0.3)),
  });
  const slide = interpolate(enter, [0, 1], [width * 0.06, 0]);
  const opacity = interpolate(enter, [0, 1], [0, 1]);
  const barWidth = interpolate(enter, [0, 1], [0, 1]);

  const exit = interpolate(
    frame,
    [Math.max(1, scene.durationInFrames - Math.round(fps * 0.4)), scene.durationInFrames],
    [1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );

  const panelWidth = Math.round(width * 0.5);
  const padX = Math.round(width * 0.022);
  const padY = Math.round(height * 0.018);

  return (
    <div
      style={{
        position: "absolute",
        left: Math.round(width * 0.045),
        bottom: Math.round(height * 0.235),
        width: panelWidth,
        opacity: opacity * exit,
        transform: `translateX(${slide}px)`,
        pointerEvents: "none",
        zIndex: 65,
      }}
    >
      {kicker ? (
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: Math.round(width * 0.008),
            padding: `${Math.round(height * 0.007)}px ${Math.round(width * 0.014)}px`,
            background: style.accent,
            color: "#0A0A0A",
            fontSize: Math.round(width * 0.014),
            fontWeight: 800,
            letterSpacing: width * 0.0015,
            textTransform: "uppercase",
            borderRadius: Math.round(width * 0.004),
            fontFamily: style.sans,
            marginBottom: Math.round(height * 0.008),
          }}
        >
          <span
            style={{
              width: Math.round(width * 0.007),
              height: Math.round(width * 0.007),
              borderRadius: "50%",
              background: "#0A0A0A",
              display: "inline-block",
            }}
          />
          {kicker}
        </div>
      ) : null}

      <div
        style={{
          // Pas de backdrop-filter ici : ce flou plein cadre recalculé à
          // chaque image est très coûteux en rendu logiciel (sans GPU) et
          // quasi invisible sur un fond déjà opaque à 82 %.
          background: "rgba(8,10,14,0.82)",
          borderLeft: `${Math.max(4, Math.round(width * 0.004))}px solid ${style.accent}`,
          borderRadius: Math.round(width * 0.006),
          padding: `${padY}px ${padX}px`,
          fontFamily: style.sans,
          boxShadow: "0 12px 32px rgba(0,0,0,0.45)",
        }}
      >
        <div
          style={{
            fontSize: Math.round(width * 0.027),
            fontWeight: 800,
            color: "#FFFFFF",
            lineHeight: 1.15,
          }}
        >
          {title}
        </div>
        {subtitle ? (
          <div
            style={{
              marginTop: Math.round(height * 0.006),
              fontSize: Math.round(width * 0.017),
              fontWeight: 500,
              color: style.accent,
              lineHeight: 1.25,
            }}
          >
            {subtitle}
          </div>
        ) : null}
        <div
          style={{
            marginTop: Math.round(height * 0.012),
            height: Math.max(2, Math.round(height * 0.003)),
            width: `${barWidth * 100}%`,
            background: `linear-gradient(90deg, ${style.accent}, ${style.accent2}, transparent)`,
            borderRadius: 4,
          }}
        />
      </div>
    </div>
  );
};
