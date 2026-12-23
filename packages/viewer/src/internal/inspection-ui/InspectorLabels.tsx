import type { JSX } from "react";

import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";

/**
 * The name labels over the picture, each in the box a capture stamps it in.
 *
 * The page's own font draws the names, since the stamp's font has only Latin
 * letters and digits. Its capitals are as high as the stamp's glyphs and each
 * name is as wide as the stamp writes it, so a label covers the same part of
 * the picture in both.
 */
export function InspectorLabels(props: IInspectorLabelsProps): JSX.Element {
  return (
    <svg
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        width: "100%",
        height: "100%",
        overflow: "hidden",
        pointerEvents: "none",
      }}
    >
      {props.labels.map(
        ({
          path,
          text,
          left,
          top,
          width,
          height,
          glyphs,
        }: IAutoMovieViewerInspectorScene.ILabel): JSX.Element => (
          <g key={path} role="img" aria-label={path || "(root)"}>
            <rect x={left} y={top} width={width} height={height} fill="#000" />
            <text
              x={glyphs.left}
              y={glyphs.top + glyphs.height}
              textLength={glyphs.width}
              lengthAdjust="spacingAndGlyphs"
              fill="#fff"
              style={{
                fontFamily: "monospace",
                fontSize: glyphs.height,
                fontSizeAdjust: "cap-height 1",
              }}
            >
              {text}
            </text>
          </g>
        ),
      )}
    </svg>
  );
}

interface IInspectorLabelsProps {
  /** The kept labels of the shown picture, in CSS pixels of the canvas. */
  labels: readonly IAutoMovieViewerInspectorScene.ILabel[];
}
