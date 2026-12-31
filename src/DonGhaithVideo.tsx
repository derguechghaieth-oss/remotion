import { Audio } from "@remotion/media";
import {
  AbsoluteFill,
  Sequence,
  interpolate,
  staticFile,
  useVideoConfig,
} from "remotion";
import { Captions } from "./components/Captions";
import { KineticTitle } from "./components/KineticTitle";
import {
  BrandWatermark,
  EndFade,
  GlobalProgress,
  Overlays,
  StepBadge,
} from "./components/Overlays";
import { SceneView } from "./components/SceneView";
import { ensureStudioFonts } from "./fonts";
import type { VideoProps } from "./types";

/**
 * Composition unique du studio : le pont Python lui transmet un plan de
 * montage complet (scènes, mouvements, transitions, sous-titres, sons) et
 * Remotion n'a plus qu'à animer. Aucun contenu n'est codé en dur ici.
 */
export const DonGhaithVideo: React.FC<VideoProps> = (props) => {
  ensureStudioFonts();
  const { fps } = useVideoConfig();
  const { scenes, style, captions, narration, music, sfx } = props;
  const outroScene = scenes.find((scene) => scene.kind === "outro");

  return (
    <AbsoluteFill style={{ backgroundColor: style.bg }}>
      {scenes.map((scene, index) => (
        <Sequence
          key={`scene-${index}-${scene.fromFrame}`}
          from={Math.max(0, Math.round(scene.fromFrame))}
          durationInFrames={Math.max(1, Math.round(scene.durationInFrames))}
          premountFor={Math.min(fps * 2, 50)}
        >
          <SceneView scene={scene} style={style} />
          {scene.kineticTitle && (
             <KineticTitle text={scene.kineticTitle} color={style.accent} />
          )}
        </Sequence>
      ))}

      <Overlays accent={style.accent} level={props.effects} />

      {/* Repères créateurs persistants : progression, marque, étape. */}
      <GlobalProgress
        accent={style.accent}
        accent2={style.accent2}
        totalFrames={props.totalFrames}
      />
      <BrandWatermark
        brand={props.brand || "DON GHAITH CUT"}
        accent={style.accent}
        hideAtFrame={outroScene ? Math.round(outroScene.fromFrame) : undefined}
      />
      <StepBadge scenes={scenes} accent={style.accent} accent2={style.accent2} />

      {/* Bande de sous-titres : masque le carton incrusté dans la source. */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: "9.5%",
          background:
            "linear-gradient(180deg, rgba(5,7,13,0.96) 0%, rgba(5,7,13,0.98) 30%, #05070D 100%)",
          boxShadow: "0 -10px 24px rgba(0,0,0,0.5)",
          pointerEvents: "none",
          zIndex: 70,
        }}
      />

      <Captions captions={captions} style={style} />

      {narration ? (
        <Audio
          src={staticFile(narration)}
          volume={(frame) =>
            interpolate(
              frame,
              [0, Math.max(1, fps * 0.05), Math.max(fps * 0.1, props.totalFrames - fps * 0.3), props.totalFrames],
              [0, props.narrationVolume, props.narrationVolume, 0],
              { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
            )
          }
        />
      ) : null}

      {music ? (
        <Audio
          src={staticFile(music)}
          volume={(frame) =>
            interpolate(
              frame,
              [
                0,
                Math.max(1, fps * 0.05),
                Math.max(fps * 0.1, props.totalFrames - fps * 0.25),
                props.totalFrames,
              ],
              [0, props.musicVolume, props.musicVolume, 0],
              { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
            )
          }
        />
      ) : null}

      {/* Effets sonores ponctuels (bruitages) */}
      {sfx.map((s, i) => (
        <Audio
          key={`sfx-${i}`}
          src={staticFile(s.src)}
          volume={(frame) => {
            const startFrame = s.start * fps;
            const endFrame = startFrame + fps * 2;
            if (frame < startFrame || frame > endFrame) return 0;
            return interpolate(
              frame,
              [startFrame, startFrame + fps * 0.5, endFrame],
              [0, s.volume ?? 1, 0],
              { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
            );
          }}
        />
      ))}

      <EndFade frames={0.6} />
    </AbsoluteFill>
  );
};
