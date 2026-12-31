import { continueRender, delayRender, staticFile } from "remotion";

/**
 * Polices locales du studio, copiées dans public/fonts par le pont Python.
 * On attend réellement leur chargement avant la première image : sans cela,
 * Remotion rendrait une partie de la vidéo avec une police de secours.
 */
const FACES: Array<{ family: string; file: string; weight: string }> = [
  { family: "DGC Serif", file: "fonts/georgia.ttf", weight: "400" },
  { family: "DGC Serif", file: "fonts/georgiab.ttf", weight: "700" },
  { family: "DGC Sans", file: "fonts/Montserrat-ExtraBold.ttf", weight: "800" },
  { family: "DGC Body", file: "fonts/segoeui.ttf", weight: "400" },
  { family: "DGC Body", file: "fonts/segoeuib.ttf", weight: "700" },
];

let injected = false;

export const ensureStudioFonts = (): void => {
  if (injected) {
    return;
  }
  injected = true;

  const handle = delayRender("Chargement des polices du studio");
  const style = document.createElement("style");
  style.textContent = FACES.map(
    (face) => `
      @font-face {
        font-family: "${face.family}";
        src: url("${staticFile(face.file)}") format("truetype");
        font-weight: ${face.weight};
        font-style: normal;
        font-display: block;
      }
    `,
  ).join("\n");
  document.head.appendChild(style);

  Promise.all(
    FACES.map((face) => document.fonts.load(`${face.weight} 32px "${face.family}"`)),
  )
    .then(() => continueRender(handle))
    .catch(() => continueRender(handle));
};
