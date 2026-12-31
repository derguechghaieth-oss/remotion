import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import type { Caption, StyleProps } from "../types";

type Word = { text: string; startFrame: number };

// Style des vidéos modèles : 2 à 3 mots en MAJUSCULES par carton, le mot
// prononcé est surligné (pastille jaune, texte noir) et agrandi.
const MAX_WORDS_PER_CHUNK = 3;
const HIGHLIGHT = "#FFD400";

const wordsFor = (caption: Caption, fps: number): Word[] => {
  const words = caption.text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) {
    return [];
  }
  const from = caption.start * fps;
  const to = caption.end * fps;
  const span = Math.max(1, to - from);
  return words.map((text, index) => ({
    text,
    // Chaque mot arrive à son tour : le regard suit la voix au lieu de
    // devoir relire un bloc entier.
    startFrame: from + (index / words.length) * span * 0.86,
  }));
};

const chunkWords = (words: Word[]): Word[][] => {
  const n = words.length;
  if (n <= MAX_WORDS_PER_CHUNK) {
    return [words];
  }
  const count = Math.ceil(n / MAX_WORDS_PER_CHUNK);
  const chunks: Word[][] = [];
  let cursor = 0;
  for (let c = 0; c < count; c += 1) {
    const size = Math.ceil((n - cursor) / (count - c));
    chunks.push(words.slice(cursor, cursor + size));
    cursor += size;
  }
  return chunks;
};

const WordView: React.FC<{
  word: Word;
  frame: number;
  fps: number;
  active: boolean;
}> = ({ word, frame, fps, active }) => {
  const local = frame - word.startFrame;
  const appear = spring({
    frame: Math.max(0, local),
    fps,
    config: { damping: 200, mass: 0.35, stiffness: 220 },
    durationInFrames: 8,
  });
  const opacity = local < 0 ? 0 : interpolate(appear, [0, 1], [0, 1]);
  // Effet 3D : rotation sur l'axe X + scale progressif
  const rotation = interpolate(appear, [0, 1], [-40, 0]);
  // Scale : 0.82 → 1.0 (inactif) / 1.18 (actif, mot prononcé)
  const baseScale = interpolate(appear, [0, 1], [0.82, 1]);
  const scale = active ? baseScale * 1.18 : baseScale;
  const isNumber = /\d/.test(word.text);

  return (
    <span
      style={{
        display: "inline-block",
        opacity,
        transform: `perspective(500px) rotateX(${rotation}deg) scale(${scale})`,
        color: active ? "#05070D" : isNumber ? HIGHLIGHT : "#FFFFFF",
        background: active ? HIGHLIGHT : "transparent",
        padding: active ? "2px 10px" : "0",
        borderRadius: active ? 8 : 0,
        boxShadow: active
          ? "0 0 18px rgba(255, 212, 0, 0.55), 0 4px 12px rgba(0, 0, 0, 0.45)"
          : "none",
        transformOrigin: "center bottom",
        whiteSpace: "pre-wrap",
      }}
    >
      {word.text.toUpperCase()}
    </span>
  );
};

export const Captions: React.FC<{
  captions: Caption[];
  style: StyleProps;
}> = ({ captions, style }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const time = frame / fps;

  const active = captions.filter(
    (caption) => time >= caption.start - 0.04 && time <= caption.end + 0.04,
  );
  if (active.length === 0) {
    return null;
  }

  const fontSize = Math.round(width * 0.040);
  const caption = active[active.length - 1];
  const words = wordsFor(caption, fps);
  if (words.length === 0) {
    return null;
  }
  const chunks = chunkWords(words);
  // Carton courant : le dernier groupe dont le premier mot a commencé.
  let chunkIndex = 0;
  for (let i = 0; i < chunks.length; i += 1) {
    if (frame >= chunks[i][0].startFrame) {
      chunkIndex = i;
    }
  }
  const chunk = chunks[chunkIndex];
  let currentWord = -1;
  chunk.forEach((word, index) => {
    if (frame >= word.startFrame) {
      currentWord = Math.max(currentWord, index);
    }
  });

  return (
    <AbsoluteFill
      style={{
        justifyContent: "flex-end",
        alignItems: "center",
        paddingBottom: height * 0.02,
        paddingLeft: width * 0.06,
        paddingRight: width * 0.06,
        pointerEvents: "none",
        zIndex: 80,
      }}
    >
      <div
        key={`${caption.start}-${chunkIndex}`}
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          alignItems: "center",
          columnGap: fontSize * 0.28,
          rowGap: fontSize * 0.14,
          maxWidth: width * 0.9,
          fontFamily: style.sans,
          fontWeight: 800,
          fontSize,
          lineHeight: 1.18,
          letterSpacing: fontSize * 0.005,
          textAlign: "center",
          textShadow:
            "0 4px 16px rgba(0,0,0,0.95), 0 2px 4px rgba(0,0,0,0.98), 0 0 2px rgba(0,0,0,0.9)",
          paintOrder: "stroke fill",
          WebkitTextStroke: `${Math.max(1, Math.round(fontSize * 0.04))}px rgba(0,0,0,0.65)`,
        }}
      >
        {chunk.map((word, index) => (
          <WordView
            key={`${caption.start}-${chunkIndex}-${index}-${word.text}`}
            word={word}
            frame={frame}
            fps={fps}
            active={index === currentWord}
          />
        ))}
      </div>
    </AbsoluteFill>
  );
};
