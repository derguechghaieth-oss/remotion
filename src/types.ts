export type Motion =
  | "zoom_in"
  | "zoom_in_slow"
  | "zoom_out"
  | "zoom_out_slow"
  | "zoom_in_fast"
  | "zoom_out_fast"
  | "pan_left"
  | "pan_right"
  | "pan_up"
  | "pan_down"
  | "diag_in"
  | "push_left"
  | "push_right"
  | "zoom_punch"
  | "pull_back"
  | "tilt_up"
  | "tilt_down"
  | "drift"
  | "none";

export type Transition = "cut" | "fade" | "slide" | "wipe" | "zoom" | "circle" | "glitch" | "zoom_push" | "flash_cut";

export type Layout = "full" | "split";

export type SceneProps = {
  src: string | null;
  kind: "image" | "video" | "card" | "thumbnail" | "outro";
  fromFrame: number;
  durationInFrames: number;
  motion: Motion;
  transition: Transition;
  transitionInFrames: number;
  layout?: Layout; // <-- NOUVEAU
  title?: string;
  subtitle?: string;
  kineticTitle?: string; // <-- NOUVEAU
  section?: string;
  text?: string;
  fadeIn?: boolean;
  fadeOut?: boolean;
  badge?: string;
  effect?: string;
  kicker?: string;
  body?: string;
  bullets?: string[];
  number?: string;
  numberLabel?: string;
  series?: number[];
  seriesLabels?: string[];
  reaction?: string;
  /** Image déjà composée (miniature) : affichage fixe, sans mouvement caméra. */
  still?: boolean;
};

export type Caption = {
  start: number;
  end: number;
  text: string;
};

export type StyleProps = {
  accent: string;
  accent2: string;
  bg: string;
  text: string;
  serif: string;
  sans: string;
};

export type SFX = {
  start: number;
  src: string;
  volume?: number;
};

export type VideoProps = {
  fps: number;
  width: number;
  height: number;
  totalFrames: number;
  scenes: SceneProps[];
  captions: Caption[];
  narration: string | null;
  music: string | null;
  sfx: SFX[];
  musicVolume: number;
  narrationVolume: number;
  style: StyleProps;
  topic: string;
  title: string;
  brand: string;
  effects: "full" | "lite" | "none";
};
