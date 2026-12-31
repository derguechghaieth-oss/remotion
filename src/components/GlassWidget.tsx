import {
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import type { SceneProps, StyleProps } from "../types";

/**
 * Glassware Widget animé — rendu image par image (Remotion).
 *
 * Toutes les valeurs sont calculées à partir de `useCurrentFrame()` :
 * aucune animation CSS dépendante du navigateur, aucun `setTimeout`.
 *
 * Animations couvertes :
 *  1. Glass Entrance     — ressort + flou + transparence + zoom
 *  2. Floating Motion    — flottement sinusoïdal doux
 *  3. 3D Parallax        — perspective et rotation pilotées par la frame
 *  4. Dynamic Reflections— reflet lumineux qui balaie la surface
 *  5. Animated Borders   — bordure dont le dégradé tourne
 *  6. Blur Transitions   — flou d'entrée / de sortie
 *  7. Dynamic Typography — révélation mot à mot
 *  8. Animated Charts    — tracé progressif de la courbe (strokeDashoffset)
 *  9. Number Counter     — compteur qui grimpe jusqu'à la valeur
 * 10. Exit Animation     — sortie en fondu + glissement + échelle
 */

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const easeOut = (t: number): number => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);

const safeText = (value: unknown, fallback = ""): string =>
  typeof value === "string" && value.trim().length > 0 ? value : fallback;

/** 8. Animated Charts — petit graphique de tendance en SVG. */
const SparkBars: React.FC<{
  values: number[];
  labels: string[];
  progress: number; // 0 → 1
  accent: string;
  accent2: string;
  width: number;
  text: string;
}> = ({ values, labels, progress, accent, accent2, width, text }) => {
  const max = Math.max(...values, 1);
  const barW = width / Math.max(values.length, 1);
  return (
    <div style={{ width, paddingTop: 12 }}>
      <svg width={width} height={110} style={{ overflow: "visible" }}>
        {values.map((value, index) => {
          const grow = easeOut(Math.min(1, Math.max(0, progress * 1.4 - index * 0.08)));
          const h = Math.max(3, (value / max) * 92 * grow);
          return (
            <rect
              key={`bar-${index}`}
              x={index * barW + barW * 0.22}
              y={100 - h}
              width={barW * 0.56}
              height={h}
              rx={Math.min(10, barW * 0.2)}
              fill={accent}
              opacity={0.35 + 0.65 * grow}
            />
          );
        })}
        <polyline
          points={values
            .map((value, index) => `${index * barW + barW / 2},${100 - (value / max) * 92 * progress}`)
            .join(" ")}
          fill="none"
          stroke={accent2}
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={0.9}
        />
      </svg>
      {labels.length > 0 ? (
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginTop: 6,
            fontSize: text ? 12 : 0,
            color: "#FFFFFF",
            opacity: 0.75,
          }}
        >
          {labels.map((label, index) => (
            <span key={`lab-${index}`} style={{ width: barW, textAlign: "center" }}>
              {label}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
};

/** 7. Dynamic Typography — chaque mot arrive légèrement décalé. */
const RevealWords: React.FC<{
  text: string;
  frame: number;
  fps: number;
  startAt: number;
  style: React.CSSProperties;
}> = ({ text, frame, fps, startAt, style }) => {
  const words = text.trim().split(/\s+/).filter(Boolean);
  return (
    <div style={style}>
      {words.map((word, index) => {
        const local = frame - startAt - index * 2.2;
        const appear = spring({
          frame: local,
          fps,
          config: { damping: 200, mass: 0.35, stiffness: 210 },
          durationInFrames: 12,
        });
        return (
          <span
            key={`${index}-${word}`}
            style={{
              display: "inline-block",
              marginRight: "0.22em",
              opacity: appear,
              transform: `translateY(${(1 - appear) * 12}px)`,
            }}
          >
            {word}
          </span>
        );
      })}
    </div>
  );
};

/** 9. Number Counter — la valeur grimpe jusqu'au chiffre cible. */
const parseTarget = (raw: string): { target: number; suffix: string; prefix: string } => {
  const match = /([^\d]*)([\d\s.,]+)(.*)/.exec(raw || "");
  if (!match) {
    return { target: 0, suffix: "", prefix: "" };
  }
  const num = Number(match[2].replace(/[^\d]/g, ""));
  return {
    prefix: match[1] || "",
    target: Number.isFinite(num) ? num : 0,
    suffix: match[3] || "",
  };
};

export const GlassWidget: React.FC<{ scene: SceneProps; style: StyleProps }> = ({
  scene,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();

  const total = Math.max(2, scene.durationInFrames || fps * 4);
  const exitFrames = Math.min(Math.round(fps * 0.55), Math.floor(total * 0.25));
  const exitStart = Math.max(1, total - exitFrames);

  // 1. Glass Entrance — ressort + zoom + transparence.
  const enter = spring({
    frame,
    fps,
    config: { damping: 16, mass: 0.9, stiffness: 120 },
    durationInFrames: Math.min(Math.round(fps * 0.8), Math.floor(total * 0.4)),
  });
  const enterOpacity = interpolate(enter, [0, 1], [0, 1]);
  const enterScale = interpolate(enter, [0, 1], [0.86, 1]);

  // 6. Blur Transitions — flou d'entrée et de sortie.
  const blurIn = interpolate(enter, [0, 1], [22, 0]);
  const exit = interpolate(frame, [exitStart, total], [0, 1], clamp);
  const blurOut = exit * 14;
  const exitOpacity = interpolate(exit, [0, 1], [1, 0]);
  const exitShift = interpolate(exit, [0, 1], [0, -28]);
  const exitScale = interpolate(exit, [0, 1], [1, 0.94]);

  // 2. Floating Motion — flottement sinusoïdal doux.
  const floatY = Math.sin(frame / 18) * 6;
  const floatX = Math.cos(frame / 26) * 3;

  // 3. 3D Parallax — rotation légère pilotée par la frame.
  const p = total <= 1 ? 0 : frame / total;
  const rotY = Math.sin(p * Math.PI * 2) * 3.2;
  const rotX = Math.cos(p * Math.PI * 1.5) * 1.8;
  const parallaxX = Math.sin(p * Math.PI * 2) * 6;
  const parallaxY = Math.cos(p * Math.PI * 2) * 4;

  // 4. Dynamic Reflections — un reflet balaie la surface.
  const sweep = interpolate(frame % Math.round(fps * 4.5), [0, Math.round(fps * 4.5)], [-40, 140]);

  // 5. Animated Borders — l'angle du dégradé de bordure tourne.
  const borderAngle = (frame * 1.35) % 360;

  // 8. Animated Charts — progression du tracé.
  const chartProgress = interpolate(frame, [Math.round(fps * 0.4), Math.round(fps * 1.8)], [0, 1], clamp);

  // Données du widget, choisies selon le contenu de la scène.
  const number = safeText(scene.number);
  const bullets = (scene.bullets || []).filter((b) => b && b.trim().length > 0).slice(0, 4);
  const series = (scene.series || []).filter((v) => Number.isFinite(v));
  const title = safeText(scene.title);
  const kicker = safeText(scene.kicker);
  const subtitle = safeText(scene.subtitle);
  const body = safeText(scene.body);

  // Étiquette lisible pour le spectateur : le nom technique de la réaction
  // (« pop_reaction ») n'est jamais montré tel quel.
  const reactionSource = `${title} ${body}`;
  const reactionTag = /\d/.test(reactionSource)
    ? "CHIFFRE CLÉ"
    : /\?/.test(reactionSource)
      ? "LA QUESTION"
      : "À RETENIR";

  const hasContent = Boolean(number || bullets.length || series.length || title || subtitle || body);
  if (!hasContent) {
    return null;
  }

  const cardWidth = Math.round(width * 0.66);
  const pad = Math.round(width * 0.045);
  const radius = Math.round(width * 0.05);
  const accent = style.accent;
  const accent2 = style.accent2;

  // Zone sûre 9:16 : on évite le bas (sous-titres ≈ 21 %) et le haut (10 %).
  const topZone = Math.round(height * 0.115);
  const bottomZone = Math.round(height * 0.235);

  // 9. Number Counter — valeur animée.
  const parsed = number ? parseTarget(number) : null;
  const countProgress = interpolate(frame, [Math.round(fps * 0.35), Math.round(fps * 2.1)], [0, 1], clamp);
  const counted = parsed ? Math.round(parsed.target * easeOut(countProgress)) : 0;

  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top: topZone,
        bottom: bottomZone,
        display: "flex",
        alignItems: "flex-end",
        justifyContent: "flex-start",
        paddingLeft: Math.round(width * 0.085),
        paddingRight: Math.round(width * 0.085),
        pointerEvents: "none",
        perspective: 1400,
      }}
    >
      <div
        style={{
          width: cardWidth,
          padding: pad,
          borderRadius: radius,
          // Verre translucide : fond dégradé, bordure lumineuse, ombre profonde.
          background: `linear-gradient(135deg, rgba(255,255,255,0.20) 0%, rgba(255,255,255,0.07) 42%, ${accent2}22 100%)`,
          border: `1.5px solid rgba(255,255,255,0.28)`,
          boxShadow: `0 24px 60px rgba(0,0,0,0.45), 0 2px 0 rgba(255,255,255,0.22) inset, 0 -1px 0 rgba(255,255,255,0.10) inset`,
          backdropFilter: `blur(${Math.round(18 + blurIn)}px) saturate(140%)`,
          WebkitBackdropFilter: `blur(${Math.round(18 + blurIn)}px) saturate(140%)`,
          color: "#FFFFFF",
          fontFamily: style.sans,
          opacity: enterOpacity * exitOpacity,
          transform: `translate3d(${floatX + parallaxX}px, ${floatY + parallaxY + exitShift}px, 0) rotateX(${rotX}deg) rotateY(${rotY}deg) scale(${enterScale * exitScale})`,
          transformStyle: "preserve-3d",
          filter: `blur(${blurIn + blurOut}px)`,
          overflow: "hidden",
          position: "relative",
        }}
      >
        {/* 5. Animated Borders — liseré dont le dégradé tourne. */}
        <div
          style={{
            position: "absolute",
            inset: -2,
            borderRadius: radius + 2,
            padding: 2,
            background: `conic-gradient(from ${borderAngle}deg, ${accent} 0deg, rgba(255,255,255,0.0) 90deg, ${accent2} 180deg, rgba(255,255,255,0.0) 270deg, ${accent} 360deg)`,
            WebkitMask: "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)",
            WebkitMaskComposite: "xor",
            maskComposite: "exclude",
            pointerEvents: "none",
          }}
        />

        {/* 4. Dynamic Reflections — reflet qui balaie. */}
        <div
          style={{
            position: "absolute",
            top: "-40%",
            bottom: "-40%",
            left: `${sweep}%`,
            width: "36%",
            transform: "skewX(-18deg)",
            background:
              "linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.42) 50%, rgba(255,255,255,0) 100%)",
            mixBlendMode: "screen",
            pointerEvents: "none",
          }}
        />

        <div style={{ position: "relative" }}>
          {kicker ? (
            <div
              style={{
                fontSize: Math.round(width * 0.024),
                letterSpacing: width * 0.006,
                textTransform: "uppercase",
                color: accent,
                fontWeight: 700,
                marginBottom: Math.round(height * 0.008),
              }}
            >
              {kicker}
            </div>
          ) : null}

          {parsed && number ? (
            <>
              {/* 9. Number Counter */}
              <div
                style={{
                  fontFamily: style.serif,
                  fontWeight: 800,
                  fontSize: Math.round(width * 0.118),
                  lineHeight: 1.0,
                  color: "#FFFFFF",
                  textShadow: "0 4px 24px rgba(0,0,0,0.45)",
                }}
              >
                {parsed.prefix}
                {counted.toLocaleString("fr-FR")}
                {parsed.suffix}
              </div>
              {scene.numberLabel ? (
                <div
                  style={{
                    marginTop: Math.round(height * 0.006),
                    fontSize: Math.round(width * 0.03),
                    color: "#FFFFFF",
                    opacity: 0.82,
                  }}
                >
                  {scene.numberLabel}
                </div>
              ) : null}
            </>
          ) : null}

          {title && !parsed ? (
            <RevealWords
              text={title}
              frame={frame}
              fps={fps}
              startAt={Math.round(fps * 0.15)}
              style={{
                fontFamily: style.serif,
                fontWeight: 700,
                fontSize: Math.round(width * 0.058),
                lineHeight: 1.1,
                color: "#FFFFFF",
              }}
            />
          ) : null}

          {subtitle && !parsed ? (
            <RevealWords
              text={subtitle}
              frame={frame}
              fps={fps}
              startAt={Math.round(fps * 0.3)}
              style={{
                marginTop: Math.round(height * 0.008),
                fontSize: Math.round(width * 0.03),
                lineHeight: 1.32,
                color: "#FFFFFF",
                opacity: 0.88,
              }}
            />
          ) : null}

          {bullets.length > 0 ? (
            <div
              style={{
                marginTop: Math.round(height * 0.01),
                display: "flex",
                flexDirection: "column",
                gap: Math.round(height * 0.009),
              }}
            >
              {bullets.map((item, index) => {
                const appear = easeOut(
                  interpolate(
                    frame,
                    [Math.round(fps * 0.45) + index * Math.round(fps * 0.2), Math.round(fps * 0.45) + index * Math.round(fps * 0.2) + Math.round(fps * 0.35)],
                    [0, 1],
                    clamp,
                  ),
                );
                return (
                  <div
                    key={`bullet-${index}`}
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      gap: Math.round(width * 0.02),
                      opacity: appear,
                      transform: `translateX(${(1 - appear) * 14}px)`,
                      fontSize: Math.round(width * 0.03),
                      lineHeight: 1.3,
                      color: "#FFFFFF",
                    }}
                  >
                    <span
                      style={{
                        marginTop: Math.round(width * 0.012),
                        width: Math.round(width * 0.012),
                        height: Math.round(width * 0.012),
                        borderRadius: "50%",
                        background: accent,
                        flexShrink: 0,
                      }}
                    />
                    <span>{item}</span>
                  </div>
                );
              })}
            </div>
          ) : null}

          {series.length > 1 ? (
            <SparkBars
              values={series}
              labels={scene.seriesLabels || []}
              progress={chartProgress}
              accent={accent}
              accent2={accent2}
              width={cardWidth - pad * 2}
              text={body}
            />
          ) : null}

          {body && !bullets.length && !series.length ? (
            <div
              style={{
                marginTop: Math.round(height * 0.008),
                fontSize: Math.round(width * 0.028),
                lineHeight: 1.34,
                color: "#FFFFFF",
                opacity: 0.86 * enterOpacity,
              }}
            >
              {body}
            </div>
          ) : null}

          {scene.reaction ? (
            <div
              style={{
                marginTop: Math.round(height * 0.012),
                display: "inline-block",
                padding: `${Math.round(height * 0.006)}px ${Math.round(width * 0.028)}px`,
                borderRadius: Math.round(width * 0.04),
                background: `linear-gradient(135deg, ${accent}, ${accent2})`,
                color: "#FFFFFF",
                fontWeight: 800,
                fontSize: Math.round(width * 0.026),
                textTransform: "uppercase",
                letterSpacing: width * 0.004,
                opacity: interpolate(frame, [Math.round(fps * 0.6), Math.round(fps * 1.0)], [0, 1], clamp),
                transform: `scale(${interpolate(frame, [Math.round(fps * 0.6), Math.round(fps * 1.0)], [0.6, 1], clamp)})`,
                boxShadow: `0 6px 18px ${accent}66`,
              }}
            >
              {reactionTag}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
};
