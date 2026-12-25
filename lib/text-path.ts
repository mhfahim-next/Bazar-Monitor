import "server-only";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import * as hb from "harfbuzzjs";

// Turns Bangla text into outlines. Server-side picture tools do not join Bangla letters correctly, and a server
// has no Bangla font installed, so the letters are joined here (HarfBuzz) and drawn as plain shapes.
const load = (file: string) => new hb.Face(new hb.Blob(readFileSync(join(process.cwd(), "assets/fonts", file))));
let faces: { bangla: hb.Face; latin: hb.Face } | undefined;
const fonts = new Map<string, hb.Font>();

function fontFor(script: "bangla" | "latin", weight: number) {
  faces ??= { bangla: load("anek-bangla.ttf"), latin: load("anek-latin.ttf") };
  const key = `${script} ${weight}`;
  let font = fonts.get(key);
  if (!font) {
    font = new hb.Font(faces[script]);
    font.setVariations([new hb.Variation("wght", weight)]);
    fonts.set(key, font);
  }
  return font;
}

const round = (n: number) => Math.round(n * 100) / 100;

/** The outline of one line starting at 0,0 on its baseline, and its width. */
function outline(text: string, size: number, weight: number) {
  let x = 0, svg = "";
  // The Bangla font has no Latin letters and no dash.
  for (const run of text.match(/[!-~–]+|[^!-~–]+/g) ?? []) {
    const script = /^[!-~–]/.test(run) ? "latin" : "bangla";
    const font = fontFor(script, weight), scale = size / faces![script].upem;
    const buffer = new hb.Buffer();
    buffer.addText(run);
    buffer.guessSegmentProperties();
    hb.shape(font, buffer);
    const positions = buffer.getGlyphPositions();
    buffer.getGlyphInfos().forEach((glyph, i) => {
      const at = positions[i], d = font.glyphToPath(glyph.codepoint);
      if (d) svg += `<path transform="translate(${round(x + at.xOffset * scale)} ${round(-at.yOffset * scale)}) scale(${scale} ${-scale})" d="${d}"/>`;
      x += at.xAdvance * scale;
    });
  }
  return { svg, width: x };
}

/** One line of text for an SVG, made smaller until it fits `max`. */
export function textPath(text: string, { x, y, size, weight = 500, fill, align = "left", max = Infinity }: {
  x: number; y: number; size: number; weight?: number; fill: string; align?: "left" | "right" | "center"; max?: number;
}) {
  let line = outline(text, size, weight);
  if (line.width > max) line = outline(text, size * (max / line.width), weight);
  const left = align === "left" ? x : align === "right" ? x - line.width : x - line.width / 2;
  return `<g fill="${fill}" transform="translate(${round(left)} ${y})">${line.svg}</g>`;
}
