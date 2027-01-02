import {
  AbsoluteFill,
  Easing,
  Img,
  OffthreadVideo,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import type { Motion, SceneProps, StyleProps } from "../types";
import { NewsLowerThird } from "./NewsLowerThird";

type Transform = { scale: number; x: number; y: number };

const smooth = (value: number): number =>
  Easing.inOut(Easing.sin)(Math.min(1, Math.max(0, value)));

/**
 * Mouvements de caméra simulés. Chaque preset est volontairement sobre :
 * un plan documentaire ne doit pas ressembler à une publicité.
 */
export const motionTransform = (motion: Motion, progress: number): Transform => {
  const p = smooth(progress);
  switch (motion) {
    case "zoom_in":
      return { scale: 1 + 0.12 * p, x: 0, y: 0 };
    case "zoom_in_slow":
      return { scale: 1 + 0.06 * p, x: 0, y: 0 };
    case "zoom_out":
      return { scale: 1.12 - 0.12 * p, x: 0, y: 0 };
    case "zoom_out_slow":
      return { scale: 1.06 - 0.06 * p, x: 0, y: 0 };
    case "zoom_in_fast":
      return { scale: 1 + 0.18 * p, x: 0, y: 0 };
    case "zoom_out_fast":
      return { scale: 1.18 - 0.18 * p, x: 0, y: 0 };
    // Punch-in créateur : grosse poussée immédiate (ease-out cubique) puis
    // dérive lente, comme les zoom punch des vidéos modèles.
    case "zoom_punch":
      return { scale: 1 + 0.17 * (1 - Math.pow(1 - p, 3)), x: 0, y: 0 };
    case "pull_back":
      return { scale: 1.16 - 0.16 * (1 - Math.pow(1 - p, 3)), x: 0, y: 0 };
    case "tilt_up":
      return { scale: 1.1, x: 0, y: 2.6 - 5.2 * p };
    case "tilt_down":
      return { scale: 1.1, x: 0, y: -2.6 + 5.2 * p };
    case "pan_left":
      return { scale: 1.14, x: 2.4 - 4.8 * p, y: 0 };
    case "pan_right":
      return { scale: 1.14, x: -2.4 + 4.8 * p, y: 0 };
    case "pan_up":
      return { scale: 1.14, x: 0, y: 2.4 - 4.8 * p };
    case "pan_down":
      return { scale: 1.14, x: 0, y: -2.4 + 4.8 * p };
    case "diag_in":
      return { scale: 1.04 + 0.1 * p, x: 1.6 - 3.2 * p, y: 1.2 - 2.4 * p };
    case "push_left":
      return { scale: 1.2, x: 3 - 6 * p, y: 0 };
    case "push_right":
      return { scale: 1.2, x: -3 + 6 * p, y: 0 };
    case "drift":
      return {
        scale: 1.045,
        x: Math.sin(p * Math.PI) * 0.9,
        y: Math.cos(p * Math.PI) * 0.6,
      };
    case "none":
    default:
      return { scale: 1, x: 0, y: 0 };
  }
};

const Media: React.FC<{ scene: SceneProps }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const progress = durationInFrames <= 1 ? 0 : frame / (durationInFrames - 1);
  const { scale, x, y } = motionTransform(scene.motion, progress);
  // Caméra cinématique 3D : rotation perspective + dérive Z pour donner
  // de la profondeur à l'image (effet utilisé par les vidéos virales).
  const camRotY = interpolate(progress, [0, 1], [-1.6, 1.6], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const camRotX = interpolate(progress, [0, 1], [0.5, -0.5], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const camZ = interpolate(progress, [0, 1], [0, 14], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  // La miniature composée est affichée telle quelle : aucun zoom caméra,
  // sinon son texte intégré (kicker en haut, crédit en bas) est rogné.
  const transform = scene.still
    ? "none"
    : `perspective(1100px) translate3d(${x}%, ${y}%, ${camZ}px) rotateX(${camRotX}deg) rotateY(${camRotY}deg) scale(${scale})`;

  if (!scene.src) {
    return null;
  }

  const shared: React.CSSProperties = {
    width: "100%",
    height: "100%",
    objectFit: "cover",
    transform,
    transformStyle: "preserve-3d",
    willChange: "transform",
    // Filtre d'amélioration d'image : contraste, saturation et légère luminosité
    // pour un rendu plus net et cinématographique (color grading léger).
    filter: "contrast(1.06) saturate(1.12) brightness(1.03)",
  };

  if (scene.kind === "video") {
    return <OffthreadVideo src={staticFile(scene.src)} style={shared} />;
  }

  return <Img src={staticFile(scene.src)} style={shared} />;
};

const CardContent: React.FC<{ scene: SceneProps; style: StyleProps }> = ({
  scene,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();
  const rule = interpolate(frame, [4, 26], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
  const rise = interpolate(frame, [0, 18], [18, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
  const label = (scene.section || "").toUpperCase();
  const titleSize = Math.round(width * 0.072);
  const labelSize = Math.round(width * 0.026);
  const sectionKey = (scene.section || "").toLowerCase();
  const bgTint =
    sectionKey.includes("intro") || sectionKey.includes("conclu")
      ? `${style.accent}1A`
      : sectionKey.includes("develop")
        ? `${style.accent2}14`
        : `${style.accent}10`;
  const bigText = (scene.body || scene.subtitle || scene.title || "").trim();
  const showBig = !!bigText && bigText !== scene.title;

  const cardRotY = interpolate(frame, [0, durationInFrames || 1], [-1.2, 1.2], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(120% 90% at 50% 30%, ${bgTint} 0%, ${style.bg} 70%)`,
        justifyContent: "center",
        alignItems: "center",
        padding: `0 ${Math.round(width * 0.08)}px`,
        textAlign: "center",
        transform: `perspective(1200px) rotateY(${cardRotY}deg)`,
        transformStyle: "preserve-3d",
      }}
    >
      {scene.number ? (
        // Badge d'étape numéroté (cercle accent) — signature des vidéos
        // modèles : « 01 · LE CONTEXTE », « 02 · … ».
        <div
          style={{
            width: Math.round(width * 0.125),
            height: Math.round(width * 0.125),
            borderRadius: "50%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: `linear-gradient(135deg, ${style.accent}, ${style.accent2})`,
            color: "#060A14",
            fontFamily: style.sans,
            fontWeight: 800,
            fontSize: Math.round(width * 0.055),
            letterSpacing: 0,
            opacity: rule,
            transform: `scale(${0.6 + 0.4 * rule}) translateY(${rise}px)`,
            boxShadow: `0 10px 30px ${style.accent}55, 0 0 0 ${Math.round(width * 0.008)}px rgba(255,255,255,0.14)`,
            marginBottom: Math.round(height * 0.022),
          }}
        >
          {scene.number}
        </div>
      ) : null}
      <div
        style={{
          fontFamily: style.sans,
          fontSize: labelSize,
          letterSpacing: labelSize * 0.34,
          color: style.accent,
          opacity: rule,
          transform: `translateY(${rise}px)`,
        }}
      >
        {label}
      </div>
      <div
        style={{
          marginTop: height * 0.028,
          fontFamily: style.serif,
          fontWeight: 700,
          fontSize: titleSize,
          lineHeight: 1.08,
          color: style.text,
          transform: `translateY(${rise}px)`,
        }}
      >
        {scene.title || ""}
      </div>
      <div
        style={{
          marginTop: height * 0.03,
          height: 3,
          width: width * 0.22 * rule,
          background: style.accent,
          borderRadius: 2,
        }}
      />
      {showBig ? (
        <div
          style={{
            marginTop: height * 0.032,
            fontFamily: style.serif,
            fontWeight: 500,
            fontSize: Math.round(width * 0.046),
            lineHeight: 1.22,
            color: style.text,
            opacity: 0.88 * rule,
            maxWidth: width * 0.78,
            fontStyle: "italic",
          }}
        >
          {bigText}
        </div>
      ) : scene.subtitle ? (
        <div
          style={{
            marginTop: height * 0.024,
            fontFamily: style.serif,
            fontSize: Math.round(width * 0.032),
            color: style.text,
            opacity: 0.72 * rule,
            maxWidth: width * 0.72,
          }}
        >
          {scene.subtitle}
        </div>
      ) : null}
      <div style={{ height: fps * 0.01 }} />
    </AbsoluteFill>
  );
};

/**
 * Overlay de réaction (mème léger) : icône qui "poppe" sur un fait clé ou un
 * moment de chute d'énergie. Apparaît uniquement si scene.reaction est défini.
 * L'effet est un scale + fade rapide (pop) pour attirer l'œil sans casser le
 * ton documentaire. Utilisé avec parcimonie (3 à 4 fois par vidéo max).
 */
const REACTION_EMOJIS = ["🔥", "🧀", "😮", "🤯", "⚡", "💡", "🧠", "👀", "😲", "⭐", "🥖", "🍽️"];
const REACTION_FOOD = ["🧀", "🥖", "🍽️", "🤤", "😋", "🔥", "⭐", "😲"];

const ReactionOverlay: React.FC<{ scene: SceneProps; style: StyleProps }> = ({
  scene,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();

  if (!scene.reaction) return null;

  // Sticker créateur : pop (0 → 1.25 → 1), léger balancement, durée ~1.5 s.
  const pop = interpolate(frame, [0, Math.round(fps * 0.2), Math.round(fps * 0.5)], [0, 1.25, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
  const opacity = interpolate(
    frame,
    [0, Math.round(fps * 0.15), Math.round(fps * 1.1), Math.round(fps * 1.5)],
    [0, 1, 1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );
  if (opacity <= 0.001) return null;

  // Emoji stable par scène (somme des codes du titre : pas de clignotement).
  const key = `${scene.title || ""}${scene.body || ""}`;
  let seed = 0;
  for (let i = 0; i < key.length; i += 1) seed = (seed * 31 + key.charCodeAt(i)) >>> 0;
  const isFood = /fromage|ossau|lait|brebis|berg|pasteur|affin|go[uû]t|terroir|saveur|manger|cuisine/i.test(key);
  const pool = isFood ? REACTION_FOOD : REACTION_EMOJIS;
  const emoji = pool[seed % pool.length];
  const tilt = (seed % 21) - 10; // -10° à +10°
  const wiggle = Math.sin(frame / 4.2) * 5;

  return (
    <AbsoluteFill
      style={{
        display: "flex",
        // AbsoluteFill est une colonne flex : flex-start = haut, flex-end = droite.
        justifyContent: "flex-start",
        alignItems: "flex-end",
        paddingTop: Math.round(height * 0.185),
        paddingRight: Math.round(width * 0.055),
        pointerEvents: "none",
        zIndex: 50,
      }}
    >
      <div
        style={{
          fontSize: Math.round(width * 0.165),
          lineHeight: 1,
          // Le halo vient déjà de boxShadow ci-dessous : le double
          // drop-shadow sur le glyphe était recalculé à chaque image en
          // logiciel pour un rendu quasi identique.
          transform: `scale(${pop}) rotate(${tilt + wiggle}deg)`,
          opacity,
          // Fond translucide sans backdrop-filter : sur 1080×1920 en rendu
          // logiciel, ce flou sur le sticker coûtait plusieurs secondes/image.
          background: "rgba(20,24,34,0.72)",
          padding: Math.round(width * 0.022),
          borderRadius: Math.round(width * 0.045),
          border: `2px solid ${style.accent}`,
          boxShadow: `0 0 24px ${style.accent}44`,
        }}
      >
        {emoji}
      </div>
    </AbsoluteFill>
  );
};

const ThumbnailContent: React.FC<{ scene: SceneProps; style: StyleProps }> = ({
  scene,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const titleIn = interpolate(frame, [6, 30], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
  const lineIn = interpolate(frame, [18, 40], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
  const badgeIn = interpolate(frame, [2, 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const out = interpolate(
    frame,
    [Math.max(1, (scene.durationInFrames || fps * 3) - 14), scene.durationInFrames || fps * 3],
    [1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );

  return (
    <AbsoluteFill style={{ opacity: out }}>
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(180deg, rgba(0,0,0,0.0) 0%, rgba(0,0,0,0.0) 38%, rgba(0,0,0,0.68) 100%)",
        }}
      />
      <AbsoluteFill
        style={{
          justifyContent: "flex-end",
          alignItems: "flex-start",
          padding: `${Math.round(height * 0.09)}px ${Math.round(width * 0.075)}px`,
        }}
      >
        <div
          style={{
            fontFamily: style.sans,
            fontSize: Math.round(width * 0.024),
            letterSpacing: width * 0.009,
            color: style.accent,
            opacity: badgeIn,
            marginBottom: height * 0.016,
          }}
        >
          {scene.badge || "DON GHAITH CUT"}
        </div>
        <div
          style={{
            fontFamily: style.serif,
            fontWeight: 700,
            fontSize: Math.round(width * 0.105),
            lineHeight: 1.02,
            color: "#FFFFFF",
            textShadow: "0 6px 34px rgba(0,0,0,0.85), 0 2px 10px rgba(0,0,0,0.65)",
            opacity: titleIn,
            transform: `translateY(${(1 - titleIn) * 26}px)`,
            maxWidth: width * 0.86,
          }}
        >
          {scene.title || ""}
        </div>
        <div
          style={{
            marginTop: height * 0.022,
            height: 4,
            width: width * 0.3 * lineIn,
            background: style.accent,
            borderRadius: 2,
          }}
        />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/**
 * Carton de fin « créateur » (vidéos modèles) : fond noir, marque en très
 * grand, question à l'audience, pastille d'abonnement et poignée sociale.
 */
const OutroCard: React.FC<{ scene: SceneProps; style: StyleProps }> = ({
  scene,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const brandIn = interpolate(frame, [2, Math.round(fps * 0.45)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
  const lineIn = interpolate(frame, [Math.round(fps * 0.3), Math.round(fps * 0.75)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
  const titleIn = interpolate(frame, [Math.round(fps * 0.5), Math.round(fps * 0.95)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
  const ctaIn = interpolate(frame, [Math.round(fps * 0.85), Math.round(fps * 1.3)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.back(1.6)),
  });
  const pulse = 1 + 0.035 * Math.sin(frame / 5);

  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(90% 70% at 50% 38%, ${style.accent}22 0%, ${style.bg} 58%, #000000 100%)`,
        justifyContent: "center",
        alignItems: "center",
        padding: `0 ${Math.round(width * 0.08)}px`,
        textAlign: "center",
      }}
    >
      <div
        style={{
          fontFamily: style.sans,
          fontWeight: 800,
          fontSize: Math.round(width * 0.024),
          letterSpacing: width * 0.008,
          color: style.accent,
          opacity: brandIn,
          marginBottom: Math.round(height * 0.018),
        }}
      >
        {(scene.kicker || "MERCI D'AVOIR REGARDÉ").toUpperCase()}
      </div>
      <div
        style={{
          fontFamily: style.sans,
          fontWeight: 800,
          fontSize: Math.round(width * 0.105),
          lineHeight: 1.0,
          letterSpacing: -width * 0.002,
          color: "#FFFFFF",
          opacity: brandIn,
          transform: `scale(${0.9 + 0.1 * brandIn})`,
          textShadow: `0 0 40px ${style.accent}55, 0 6px 24px rgba(0,0,0,0.8)`,
        }}
      >
        {(scene.badge || "DON GHAITH CUT").toUpperCase()}
      </div>
      <div
        style={{
          marginTop: Math.round(height * 0.022),
          height: Math.max(3, Math.round(width * 0.006)),
          width: width * 0.34 * lineIn,
          background: `linear-gradient(90deg, ${style.accent}, ${style.accent2})`,
          borderRadius: 4,
          boxShadow: `0 0 18px ${style.accent}88`,
        }}
      />
      {scene.title ? (
        <div
          style={{
            marginTop: Math.round(height * 0.04),
            fontFamily: style.serif,
            fontWeight: 700,
            fontSize: Math.round(width * 0.062),
            lineHeight: 1.12,
            color: "#FFFFFF",
            maxWidth: width * 0.84,
            opacity: titleIn,
            transform: `translateY(${(1 - titleIn) * 18}px)`,
          }}
        >
          {scene.title}
        </div>
      ) : null}
      {scene.subtitle ? (
        <div
          style={{
            marginTop: Math.round(height * 0.018),
            fontFamily: style.serif,
            fontSize: Math.round(width * 0.034),
            lineHeight: 1.3,
            color: "rgba(255,255,255,0.78)",
            maxWidth: width * 0.8,
            opacity: titleIn * 0.95,
          }}
        >
          {scene.subtitle}
        </div>
      ) : null}
      <div
        style={{
          marginTop: Math.round(height * 0.05),
          padding: `${Math.round(height * 0.014)}px ${Math.round(width * 0.06)}px`,
          borderRadius: 999,
          background: `linear-gradient(135deg, ${style.accent}, ${style.accent2})`,
          color: "#05070D",
          fontFamily: style.sans,
          fontWeight: 800,
          fontSize: Math.round(width * 0.034),
          letterSpacing: width * 0.003,
          opacity: ctaIn,
          transform: `scale(${(0.7 + 0.3 * ctaIn) * pulse})`,
          boxShadow: `0 14px 36px ${style.accent}55`,
        }}
      >
        ABONNE-TOI · PARTAGE
      </div>
      <div
        style={{
          marginTop: Math.round(height * 0.02),
          fontFamily: style.sans,
          fontSize: Math.round(width * 0.024),
          letterSpacing: width * 0.006,
          color: "rgba(255,255,255,0.55)",
          opacity: ctaIn,
        }}
      >
        @DONGHAITHCUT
      </div>
    </AbsoluteFill>
  );
};

const transitionStyle = (
  transition: SceneProps["transition"],
  p: number,
): React.CSSProperties => {
  switch (transition) {
    case "fade":
      return { opacity: p };
    case "slide":
      return { transform: `translateX(${(1 - p) * 100}%)` };
    case "wipe":
      return { clipPath: `inset(0 ${(1 - p) * 100}% 0 0)` };
    case "zoom":
      return { opacity: p, transform: `scale(${0.92 + 0.08 * p})` };
    case "circle":
      return { clipPath: `circle(${p * 76}% at 50% 50%)` };
    // --- Transitions virales (vidéos modèles) ---
    case "glitch": {
      // Split RGB (double drop-shadow rouge/cyan) + secousse horizontale +
      // zoom pendant l'entrée du plan.
      const j = 1 - p;
      const dx = Math.max(3, j * 22);
      const jitter = Math.sin(p * Math.PI * 7) * j * 16;
      return {
        opacity: Math.min(1, p * 2.2),
        transform: `scale(${1 + 0.07 * j}) translateX(${jitter}px)`,
        filter:
          j > 0.02
            ? `drop-shadow(${dx}px 0 0 rgba(255,40,90,0.8)) drop-shadow(${-dx}px 0 0 rgba(0,225,255,0.8)) contrast(${1 + 0.3 * j}) saturate(${1 + 0.4 * j})`
            : "none",
      };
    }
    case "zoom_push":
      // Zoom brutal sur le centre puis swap (punch-in).
      return {
        opacity: Math.min(1, p * 1.6),
        transform: `scale(${1.28 - 0.28 * p})`,
        filter: p < 0.35 ? `brightness(${1 + 0.35 * (1 - p / 0.35)})` : "none",
      };
    case "flash_cut":
      // Coupure nette + flash lumineux bref.
      return {
        opacity: p < 0.08 ? 0 : Math.min(1, (p - 0.08) * 3),
        filter: p < 0.5 ? `brightness(${1 + 0.8 * (1 - p * 2)}) saturate(${1 + 0.4 * (1 - p * 2)})` : "none",
      };
    case "cut":
    default:
      return {};
  }
};

const HookPunch: React.FC<{ scene: SceneProps; style: StyleProps }> = ({
  scene,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  // Le hook punch ne s'affiche que dans les 2 premières secondes.
  const punchDuration = Math.round(fps * 2.0);
  if (frame > punchDuration) return null;

  const punch = interpolate(frame, [0, Math.round(fps * 0.35), punchDuration], [0, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
  const scale = 1 + 0.18 * punch;
  const opacity = interpolate(frame, [0, Math.round(fps * 0.15), Math.round(fps * 1.2), punchDuration], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const flash = interpolate(frame, [0, Math.round(fps * 0.08), Math.round(fps * 0.25)], [1.0, 0.4, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const text = scene.title || scene.subtitle || "";
  if (!text) return null;

  return (
    <>
      {/* Flash de luminosité initial */}
      <AbsoluteFill
        style={{
          backgroundColor: style.accent,
          opacity: flash,
          mixBlendMode: "screen",
          pointerEvents: "none",
        }}
      />
      {/* Texte oversized punché */}
      <AbsoluteFill
        style={{
          justifyContent: "center",
          alignItems: "center",
          pointerEvents: "none",
          opacity,
          transform: `scale(${scale})`,
        }}
      >
        <div
          style={{
            fontFamily: style.serif,
            fontWeight: 900,
            fontSize: Math.round(width * 0.095),
            lineHeight: 1.0,
            color: "#FFFFFF",
            textAlign: "center",
            textShadow: `0 4px 30px ${style.accent}88, 0 0 60px rgba(0,0,0,0.6)`,
            padding: `0 ${Math.round(width * 0.08)}px`,
            maxWidth: width * 0.88,
            letterSpacing: -1,
          }}
        >
          {text.toUpperCase()}
        </div>
      </AbsoluteFill>
    </>
  );
};

export const SceneView: React.FC<{ scene: SceneProps; style: StyleProps }> = ({
  scene,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const inFrames = Math.max(0, scene.transitionInFrames);
  const p =
    inFrames > 0
      ? interpolate(frame, [0, inFrames], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.out(Easing.cubic),
        })
      : 1;

  const wrapper: React.CSSProperties = {
    ...transitionStyle(scene.transition, p),
    backgroundColor: style.bg,
  };

  const isCard = scene.kind === "card";
  const isThumb = scene.kind === "thumbnail";
  const isOutro = scene.kind === "outro";
  const fadeIn = scene.fadeIn ? Math.min(1, frame / Math.max(1, fps * 0.5)) : 1;
  const fadeOut = scene.fadeOut
    ? Math.min(1, (scene.durationInFrames - frame) / Math.max(1, fps * 0.6))
    : 1;

  // Hook punch : uniquement sur la première scène de la vidéo (jamais sur
  // la miniature déjà composée, qui porte son propre texte).
  const isFirstScene = scene.fromFrame === 0 && !scene.still;
  
  // Mouvement de caméra dynamique dans les 2 premières secondes (hook)
  // Déclaré ici pour être disponible dans `wrapper`
  const hookMotion = isFirstScene
    ? interpolate(frame, [0, Math.round(fps * 0.5), Math.round(fps * 2.0)], [1.0, 1.15, 1.0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: Easing.out(Easing.cubic),
      })
    : 1;
  const hookPan = isFirstScene
    ? interpolate(frame, [0, Math.round(fps * 0.3), Math.round(fps * 1.5)], [0, 8, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: Easing.out(Easing.cubic),
      })
    : 0;

  // Halo lumineux du hook : éclaircit les 3 premières secondes (hook
  // brightness + lisibilité immédiate sur mobile), puis s'efface.
  const hookGlow = isFirstScene
    ? interpolate(
        frame,
        [0, Math.round(fps * 0.15), Math.round(fps * 1.5), Math.round(fps * 2.8)],
        [0.8, 0.4, 0.18, 0],
        {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.out(Easing.cubic),
        },
      )
    : 0;

  // Barre de progression en haut de la vidéo (progression globale)
  const { durationInFrames } = useVideoConfig();
  const progress = durationInFrames > 0 ? frame / durationInFrames : 0;

  // Bordure qui pulse sur le rythme (sinus lent, plus rapide sur le hook)
  const borderPulse = isFirstScene
    ? interpolate(frame, [0, Math.round(fps * 0.5), Math.round(fps * 1.0)], [1, 1.4, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: Easing.inOut(Easing.sin),
      })
    : interpolate(frame, [0, Math.round(fps * 0.5), Math.round(fps * 1.0)], [1, 1.1, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: Easing.inOut(Easing.sin),
      });

  // Flash de couleur d'accent au début de chaque scène (pattern interrupt visuel)
  const sceneFlash = interpolate(frame, [0, Math.round(fps * 0.15), Math.round(fps * 0.35)], [1, 0, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const isSplit = scene.layout === "split";

  const MainContent = () => (
    <>
      <Media scene={scene} />
      {/* Flash de couleur d'accent au début de chaque scène */}
      <AbsoluteFill
        style={{
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: style.accent,
          opacity: sceneFlash * 0.18,
          mixBlendMode: "screen",
          pointerEvents: "none",
          zIndex: 55,
        }}
      />
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(180deg, rgba(0,0,0,0.10) 0%, rgba(0,0,0,0) 30%, rgba(0,0,0,0) 70%, rgba(0,0,0,0.18) 100%)",
        }}
      />
      <NewsLowerThird scene={scene} style={style} />
    </>
  );

  return (
    <AbsoluteFill style={{ ...wrapper, transform: `scale(${hookMotion}) translateX(${hookPan}px)` }}>
      {isFirstScene ? <HookPunch scene={scene} style={style} /> : null}
      {/* Barre de progression */}
      <AbsoluteFill
        style={{
          top: 0,
          left: 0,
          right: 0,
          height: Math.max(2, Math.round(width * 0.006)),
          background: `linear-gradient(90deg, ${style.accent} 0%, ${style.accent} ${Math.round(progress * 100)}%, rgba(255,255,255,0.15) ${Math.round(progress * 100)}%)`,
          pointerEvents: "none",
          zIndex: 60,
          opacity: isThumb || isOutro ? 0 : 1,
        }}
      />
      <AbsoluteFill
        style={{
          overflow: "hidden",
          opacity: isThumb ? 1 : Math.min(fadeIn, fadeOut),
          filter: isFirstScene ? "brightness(1.16) saturate(1.06)" : undefined,
        }}
      >
        {isOutro ? (
          <OutroCard scene={scene} style={style} />
        ) : isCard ? (
          <CardContent scene={scene} style={style} />
        ) : isThumb ? (
          <>
            <Media scene={scene} />
            <ThumbnailContent scene={scene} style={style} />
          </>
        ) : isSplit ? (
          <div
            style={{
              display: "flex",
              width: "100%",
              height: "100%",
              backgroundColor: style.bg,
            }}
          >
            <div
              style={{
                flex: 1,
                position: "relative",
                overflow: "hidden",
                borderRight: `2px solid ${style.accent}44`,
              }}
            >
              <Media scene={scene} />
            </div>
            <div
              style={{
                flex: 1,
                position: "relative",
                display: "flex",
                flexDirection: "column",
                justifyContent: "center",
                padding: "6%",
                background: "linear-gradient(135deg, #0B0E14 0%, #151A24 100%)",
                fontFamily: style.sans,
              }}
            >
              {scene.kicker ? (
                <div
                  style={{
                    alignSelf: "flex-start",
                    padding: `${Math.round(height * 0.008)}px ${Math.round(width * 0.014)}px`,
                    background: style.accent,
                    color: "#0A0A0A",
                    fontSize: Math.round(width * 0.014),
                    fontWeight: 800,
                    letterSpacing: width * 0.0015,
                    textTransform: "uppercase",
                    borderRadius: Math.round(width * 0.004),
                    marginBottom: Math.round(height * 0.016),
                  }}
                >
                  {scene.kicker}
                </div>
              ) : null}
              {scene.title ? (
                <div
                  style={{
                    fontSize: Math.round(width * 0.034),
                    fontWeight: 900,
                    color: "#FFFFFF",
                    lineHeight: 1.12,
                  }}
                >
                  {scene.title}
                </div>
              ) : null}
              <div
                style={{
                  marginTop: Math.round(height * 0.014),
                  height: Math.max(2, Math.round(height * 0.004)),
                  width: Math.round(width * 0.1),
                  background: style.accent,
                  borderRadius: 4,
                }}
              />
              {scene.subtitle ? (
                <div
                  style={{
                    marginTop: Math.round(height * 0.016),
                    fontSize: Math.round(width * 0.019),
                    fontWeight: 500,
                    color: "#C9CED8",
                    lineHeight: 1.35,
                  }}
                >
                  {scene.subtitle}
                </div>
              ) : null}
            </div>
          </div>
        ) : (
          <MainContent />
        )}
      </AbsoluteFill>
      {hookGlow > 0.001 ? (
        <AbsoluteFill
          style={{
            backgroundColor: "#FFFFFF",
            opacity: hookGlow,
            mixBlendMode: "screen",
            pointerEvents: "none",
          }}
        />
      ) : null}
      {isOutro ? null : <ReactionOverlay scene={scene} style={style} />}
      {/* Bordure qui pulse autour de la vidéo (masquée sur la carte de fin) */}
      {isOutro ? null : (
        <AbsoluteFill
          style={{
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            border: `3px solid ${style.accent}`,
            borderRadius: Math.round(width * 0.02),
            opacity: 0.5 * borderPulse,
            pointerEvents: "none",
            zIndex: 58,
            boxShadow: `0 0 24px ${style.accent}66`,
          }}
        />
      )}
    </AbsoluteFill>
  );
};
