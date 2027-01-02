import { CalculateMetadataFunction, Composition } from "remotion";
import { DonGhaithVideo } from "./DonGhaithVideo";
import type { VideoProps } from "./types";

/**
 * Valeurs de secours : elles permettent d'ouvrir le Studio même sans plan
 * de montage fourni par le studio Python.
 */
const FALLBACK: VideoProps = {
  fps: 25,
  width: 1080,
  height: 1920,
  totalFrames: 125,
  scenes: [
    {
      src: null,
      kind: "card",
      fromFrame: 0,
      durationInFrames: 125,
      motion: "none",
      transition: "cut",
      transitionInFrames: 0,
      title: "Don Ghaith Cut",
      section: "Studio",
      subtitle: "Composition prête à recevoir un plan de montage",
    },
  ],
  captions: [],
  narration: null,
  music: null,
  sfx: [],
  musicVolume: 0.18,
  narrationVolume: 1,
  style: {
    accent: "#C9A227",
    accent2: "#8A6F2A",
    bg: "#050505",
    text: "#F5F1E6",
    serif: "DGC Serif",
    sans: "DGC Sans",
  },
  topic: "Don Ghaith Cut",
  title: "Don Ghaith Cut",
  brand: "DON GHAITH CUT",
  effects: "full",
};

const calculateMetadata: CalculateMetadataFunction<VideoProps> = ({ props }) => {
  return {
    durationInFrames: Math.max(1, Math.round(props.totalFrames || 125)),
    fps: props.fps || 25,
    width: props.width || 1080,
    height: props.height || 1920,
  };
};

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="DonGhaithCut"
      component={DonGhaithVideo}
      defaultProps={FALLBACK}
      durationInFrames={125}
      fps={25}
      width={1080}
      height={1920}
      calculateMetadata={calculateMetadata}
    />
  );
};
