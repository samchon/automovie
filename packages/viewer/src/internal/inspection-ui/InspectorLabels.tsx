import type { JSX } from "react";

import type { IAutoMovieViewerInspectorReports } from "../../inspector/IAutoMovieViewerInspectorReports";
import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import { INSPECTOR_REPORTS } from "../inspection/INSPECTOR_REPORTS";
import { useInspectorReport } from "./useInspectorReport";

/**
 * The name labels over the picture, each in the box a capture stamps it in.
 *
 * The page's own font draws the names, since the stamp's font has only Latin
 * letters and digits. Its capitals are as high as the stamp's glyphs and each
 * name is as wide as the stamp writes it, so a label covers the same part of
 * the picture in both. Several pictures may label the same path.
 */
export function InspectorLabels(props: IInspectorLabelsProps): JSX.Element {
  const { labels }: IAutoMovieViewerInspectorScene.ILabels = useInspectorReport(
    props.reports,
    INSPECTOR_REPORTS.labels,
  );
  return (
    <svg className="am-labels">
      {labels.map(
        ({
          path,
          text,
          left,
          top,
          width,
          height,
          glyphs,
        }: IAutoMovieViewerInspectorScene.ILabel,
        index: number): JSX.Element => (
          <g key={index} role="img" aria-label={path || "(root)"}>
            <rect x={left} y={top} width={width} height={height} />
            <text
              x={glyphs.left}
              y={glyphs.top + glyphs.height}
              textLength={glyphs.width}
              lengthAdjust="spacingAndGlyphs"
              fontSize={glyphs.height}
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
  /** The subject's reports, whose labels are in CSS pixels of the canvas. */
  reports: IAutoMovieViewerInspectorReports;
}
