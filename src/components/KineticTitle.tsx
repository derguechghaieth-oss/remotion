import { AbsoluteFill, useCurrentFrame, useVideoConfig, Easing, interpolate } from "remotion";

export const KineticTitle: React.FC<{
  text: string;
  color: string;
}> = ({ text, color }) => {
  const frame = useCurrentFrame();
  const { width } = useVideoConfig();

  const opacity = interpolate(frame, [0, 10], [0, 1], {
    extrapolateRight: "clamp",
  });
  const scale = interpolate(frame, [0, 10], [0.8, 1], {
    easing: Easing.bezier(0.175, 0.885, 0.32, 1.275),
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill
      style={{
        display: "flex",
        justifyContent: "flex-start",
        alignItems: "center",
        paddingTop: "15%",
        pointerEvents: "none",
        zIndex: 100,
      }}
    >
      <div
        style={{
          fontFamily: '"DGC Sans", sans-serif',
          fontSize: Math.round(width * 0.05),
          fontWeight: 900,
          color: color,
          textTransform: "uppercase",
          textAlign: "center",
          opacity,
          transform: `scale(${scale})`,
          textShadow: "0 4px 10px rgba(0,0,0,0.5)",
          padding: "10px 20px",
          background: "rgba(0,0,0,0.4)",
          borderRadius: 10,
        }}
      >
        {text}
      </div>
    </AbsoluteFill>
  );
};
