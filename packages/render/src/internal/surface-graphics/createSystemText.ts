import { AutoMovieGeometryTypography } from "@automovie/geometry";
import type {
  IAutoMovieConstraintError,
  IAutoMovieLayoutText,
  IAutoMovieResult,
  IAutoMovieSurfaceGraphicLayerText,
} from "@automovie/interface";
import * as THREE from "three";

import type { ISystemText } from "./ISystemText";
import { SYSTEM_TEXT_EM } from "./SYSTEM_TEXT_EM";
import { fitTextLines } from "./fitTextLines";

/**
 * Set a text by the text engine of the browser in the layer's colour: in the
 * families that the browser holds of the shot's fonts, or without any in its
 * system UI font and script fallback. A coloured glyph such as an emoji keeps its
 * own colours.
 *
 * The text is measured in a 96 px em, so its lines are the same at every size
 * it is drawn in. Lines break by the rules of their writing, and each paragraph
 * runs in the direction of its first letter; the browser joins and orders the
 * letters of a line. Use the browser's ascent, descent and line metrics. Text
 * that exceeds the box is drawn small enough to fit, with a finding beside it.
 * The pictures keep the canvas's first row at the top of the face.
 *
 * A host without a 2D OffscreenCanvas gives a finding and no text. The letters
 * of the system UI font depend on the host, and the pixels always do.
 */
export function createSystemText(
  faceWidth: number,
  faceDepth: number,
  layer: IAutoMovieSurfaceGraphicLayerText,
  path: string,
  families: readonly string[] = [],
  prepareBreaks: (text: string) => AutoMovieGeometryTypography.ITextBreaks =
    AutoMovieGeometryTypography.breakTextLines,
): IAutoMovieResult<ISystemText, IAutoMovieConstraintError, ISystemText | null> {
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
  const fontFamily: string = families.length === 0
    ? "system-ui"
    : families.map((family: string): string => `"${family}"`).join(", ");
  const em: number = layer.size * faceDepth;
  const boxWidth: number = (layer.width * faceWidth * SYSTEM_TEXT_EM) / em;
  const boxHeight: number = (layer.height * faceDepth * SYSTEM_TEXT_EM) / em;
  const lineHeight: number = layer.lineHeight ?? 1;
  if (em <= 0)
    return refuse("size", layer.size, "A positive font size",
      "System surface text needs positive box and font sizes",
      "Set a positive font size for the surface text.",
    );
  for (
    const [field, value] of
    [["width", boxWidth], ["height", boxHeight], ["lineHeight", lineHeight]] as const
  )
    if (value <= 0)
      return refuse(field, value, "A positive text extent",
        "System surface text needs positive box and font sizes",
        "Give the text box and the line spacing a size.",
      );
  const measuring: OffscreenCanvasRenderingContext2D | null = createContext(
    1,
    1,
    fontFamily,
  );
  if (measuring === null)
    return refuse("text", layer.text, "A browser with a 2D OffscreenCanvas.",
      "System surface text is left out, because this host has no canvas to draw it on",
      "Draw in a browser. A font of the shot needs no canvas for letters that stand side by side in reading order.",
    );

  const breaks: AutoMovieGeometryTypography.ITextBreaks = prepareBreaks(layer.text);
  // A wider box in the measuring em is a smaller letter on the face.
  const { shrink, lines: laid }: ReturnType<typeof fitTextLines<ISystemTextLines>> = fitTextLines(
    (width: number): ISystemTextLines =>
      layLines(breaks, width, lineHeight, measuring),
    boxWidth,
    boxHeight,
  );
  const width: number = boxWidth * shrink;
  const height: number = boxHeight * shrink;
  const { r, g, b }: typeof layer.color = layer.color;
  const ink: string = new THREE.Color(r, g, b).getStyle(THREE.SRGBColorSpace);
  const pictures: Map<number, THREE.CanvasTexture<OffscreenCanvas>> = new Map();

  function draw(edge: number): THREE.CanvasTexture<OffscreenCanvas> {
    const scale: number = edge / Math.max(boxWidth, boxHeight);
    const context: OffscreenCanvasRenderingContext2D = createContext(
      Math.max(1, Math.ceil(boxWidth * scale)),
      Math.max(1, Math.ceil(boxHeight * scale)),
      fontFamily,
    )!;
    const { canvas }: typeof context = context;
    const { lines, ascent, pitch }: ISystemTextLines = laid;
    context.scale(canvas.width / width, canvas.height / height);
    const align: "start" | "center" | "end" = layer.align ?? "start";
    context.textAlign =
      align === "start" ? "left" : align === "end" ? "right" : "center";
    const x: number = align === "start"
      ? 0
      : align === "end"
        ? width
        : width / 2;
    context.fillStyle = ink;
    lines.forEach(
      (
        { text, direction }: IAutoMovieLayoutText.ITextLine,
        index: number,
      ): void => {
        context.direction = direction;
        context.fillText(text, x, ascent + index * pitch);
      },
    );
    const texture: THREE.CanvasTexture<OffscreenCanvas> = new THREE.CanvasTexture(
      canvas,
    );
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.flipY = false;
    return texture;
  }
  const text: ISystemText = {
    at: (edge: number): THREE.CanvasTexture<OffscreenCanvas> => {
      const held: THREE.CanvasTexture<OffscreenCanvas> = pictures.get(edge) ?? draw(edge);
      pictures.set(edge, held);
      return held;
    },
    dispose: (): void => {
      for (const picture of pictures.values()) picture.dispose();
      pictures.clear();
    },
  };
  return shrink === 1
    ? { success: true, value: text }
    : {
        ...refuse("text", layer.text, "Text that fits its box at the stated size.",
          `The text does not fit its box and is drawn ${shrink.toFixed(2)} times smaller`,
          "Widen the box, reduce the font size or line spacing, or shorten the text.",
        ),
        value: text,
      };
}

/** Text broken into lines, in pixels of the measuring em. */
interface ISystemTextLines {
  readonly lines: readonly IAutoMovieLayoutText.ITextLine[];
  readonly ascent: number;
  readonly pitch: number;
  /** Width of the widest line, which only a single long word takes past the box. */
  readonly widest: number;
  readonly height: number;
}

function createContext(
  width: number,
  height: number,
  fontFamily: string,
): OffscreenCanvasRenderingContext2D | null {
  if (typeof OffscreenCanvas === "undefined") return null;
  const context: OffscreenCanvasRenderingContext2D | null =
    new OffscreenCanvas(width, height).getContext("2d");
  if (context === null) return null;
  context.font = `${SYSTEM_TEXT_EM}px ${fontFamily}`;
  context.textBaseline = "alphabetic";
  return context;
}

/** Break a text to a width, and measure its lines. */
function layLines(
  breaks: AutoMovieGeometryTypography.ITextBreaks,
  width: number,
  lineHeight: number,
  context: OffscreenCanvasRenderingContext2D,
): ISystemTextLines {
  function measure(
    { text: line, direction }: IAutoMovieLayoutText.ITextLine,
  ): TextMetrics {
    context.direction = direction;
    return context.measureText(line);
  }
  const lines: readonly IAutoMovieLayoutText.ITextLine[] =
    breaks(
      (line: IAutoMovieLayoutText.ITextLine): boolean =>
        measure(line).width <= width,
    );
  const primary: TextMetrics = measure({ text: "M", direction: "ltr" });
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
  return {
    lines,
    ascent,
    pitch,
    widest,
    height: lineSize + (lines.length - 1) * pitch,
  };
}
