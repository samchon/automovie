import type {
  IAutoMovieConstraintError,
  IAutoMovieResult,
  IAutoMovieSurfaceGraphicLayerText,
} from "@automovie/interface";
import * as THREE from "three";

import { SYSTEM_TEXT_EM } from "./SYSTEM_TEXT_EM";
import { SYSTEM_TEXT_MAX_BOX } from "./SYSTEM_TEXT_MAX_BOX";
import { SYSTEM_TEXT_MAX_EDGE } from "./SYSTEM_TEXT_MAX_EDGE";

/**
 * Draw white glyph coverage on transparent pixels using the current browser's
 * system UI font and script fallback. The surface material supplies the
 * colour.
 *
 * Measure in a 96 px em and scale the canvas to the layer's box, with 1024 px
 * per edge at most. Break at newlines and spaces. Use the browser's ascent,
 * descent and line metrics. Text that exceeds the box is drawn small enough to
 * fit, with a finding beside it. The caller owns the texture, which keeps the
 * canvas's first row at the top of the face.
 *
 * A host without a 2D OffscreenCanvas and a text without any extent give a finding
 * and no texture. Font choices and pixels depend
 * on the browser host. An explicit shot font gives the portable glyph geometry
 * path instead.
 */
export function createSystemTextTexture(
  faceWidth: number,
  faceDepth: number,
  layer: IAutoMovieSurfaceGraphicLayerText,
  path: string,
): IAutoMovieResult<THREE.CanvasTexture<OffscreenCanvas>, IAutoMovieConstraintError, THREE.CanvasTexture<OffscreenCanvas> | null> {
  function refuse(
    field: string,
    value: unknown,
    expected: string,
    reason: string,
    fix: string,
  ): IAutoMovieResult.IFailure<null, IAutoMovieConstraintError> {
    return {
      success: false,
      value: null,
      errors: [
        {
          domain: "constraint",
          kind: "range",
          severity: "error",
          path: `${path}.${field}`,
          value,
          expected,
          reason,
          fix,
        },
      ],
    };
  }
  const em: number = layer.size * faceDepth;
  const boxWidth: number = (layer.width * faceWidth * SYSTEM_TEXT_EM) / em;
  const boxHeight: number = (layer.height * faceDepth * SYSTEM_TEXT_EM) / em;
  const lineHeight: number = layer.lineHeight ?? 1;
  if (em <= 0)
    return refuse("size", layer.size, "A positive font size",
      "System surface text needs positive, bounded box and font sizes",
      "Set a positive font size for the surface text.",
    );
  for (
    const [field, value] of
    [["width", boxWidth], ["height", boxHeight], ["lineHeight", lineHeight]] as const
  )
    if (value <= 0 || value > SYSTEM_TEXT_MAX_BOX)
      return refuse(field, value, `A text extent within (0, ${SYSTEM_TEXT_MAX_BOX}]`,
        "System surface text needs positive, bounded box and font sizes",
        "Bring the text box and line spacing into the supported font scale.",
      );
  const scale: number = Math.min(
    1,
    SYSTEM_TEXT_MAX_EDGE / Math.max(boxWidth, boxHeight),
  );
  const canvas: OffscreenCanvas | null = typeof OffscreenCanvas === "undefined" ? null : new OffscreenCanvas(
    Math.max(1, Math.ceil(boxWidth * scale)),
    Math.max(1, Math.ceil(boxHeight * scale)),
  );
  const context: OffscreenCanvasRenderingContext2D | null = canvas?.getContext("2d") ?? null;
  if (canvas === null || context === null)
    return refuse("text", layer.text, "A browser with a 2D OffscreenCanvas.",
      "System surface text is left out, because this host has no canvas to draw it on",
      "Draw in a browser, or name a font of the shot, whose glyphs need no canvas.",
    );
  context.font = `${SYSTEM_TEXT_EM}px system-ui`;
  context.textBaseline = "alphabetic";
  context.direction = "ltr";
  const measure: (text: string) => TextMetrics = context.measureText.bind(context);

  // A wider box in the measuring em is a smaller letter on the face.
  let shrink: number = 1;
  let laid: ISystemTextLines = layLines(layer.text, boxWidth, lineHeight, measure);
  while (laid.widest > boxWidth * shrink || laid.height > boxHeight * shrink) {
    shrink *= SHRINK_STEP;
    laid = layLines(layer.text, boxWidth * shrink, lineHeight, measure);
  }
  const width: number = boxWidth * shrink;
  const height: number = boxHeight * shrink;
  const { lines, ascent, pitch }: ISystemTextLines = laid;
  context.scale(canvas.width / width, canvas.height / height);

  const align: "start" | "center" | "end" = layer.align ?? "start";
  context.textAlign =
    align === "start" ? "left" : align === "end" ? "right" : "center";
  const x: number = align === "start" ? 0 : align === "end" ? width : width / 2;
  context.fillStyle = "#fff";
  lines.forEach((line: string, index: number): void =>
    context.fillText(line, x, ascent + index * pitch),
  );

  // Colour glyphs such as emoji also contribute only their coverage.
  context.resetTransform();
  context.globalCompositeOperation = "source-in";
  context.fillRect(0, 0, canvas.width, canvas.height);

  const texture: THREE.CanvasTexture<OffscreenCanvas> = new THREE.CanvasTexture(
    canvas,
  );
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.flipY = false;
  return shrink === 1
    ? { success: true, value: texture }
    : {
        ...refuse("text", layer.text, "Text that fits its box at the stated size.",
          `System text does not fit its box and is drawn ${shrink.toFixed(2)} times smaller`,
          "Widen the box, reduce the font size or line spacing, or shorten the text.",
        ),
        value: texture,
      };
}

/** How much smaller the letters get at each try to fit them into their box. */
const SHRINK_STEP: number = 1.05;

/** Text broken into lines, in pixels of the measuring em. */
interface ISystemTextLines {
  readonly lines: readonly string[];
  readonly ascent: number;
  readonly pitch: number;
  /** Width of the widest line, which only a single long word takes past the box. */
  readonly widest: number;
  readonly height: number;
}

/** Break a text at its newlines, and at spaces where a line would exceed the width. */
function layLines(
  text: string,
  width: number,
  lineHeight: number,
  measure: (text: string) => TextMetrics,
): ISystemTextLines {
  const lines: string[] = [];
  for (const paragraph of text.split("\n")) {
    const [first, ...rest]: string[] = paragraph.split(" ");
    let line: string = first!;
    for (const word of rest) {
      const joined: string = `${line} ${word}`;
      if (measure(joined).width <= width) line = joined;
      else {
        lines.push(line);
        line = word;
      }
    }
    lines.push(line);
  }
  const primary: TextMetrics = measure("M");
  let ascent: number = primary.fontBoundingBoxAscent;
  let descent: number = primary.fontBoundingBoxDescent;
  let widest: number = 0;
  for (const line of lines) {
    const metrics: TextMetrics = measure(line);
    ascent = Math.max(ascent, metrics.actualBoundingBoxAscent);
    descent = Math.max(descent, metrics.actualBoundingBoxDescent);
    widest = Math.max(widest, metrics.width);
  }
  const lineSize: number = ascent + descent;
  const pitch: number = lineSize * lineHeight;
  return { lines, ascent, pitch, widest, height: lineSize + (lines.length - 1) * pitch };
}
