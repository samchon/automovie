import type { IAutoMovieInspectionDroppedLabel } from "@automovie/interface";
import { AutoMovieRenderInspection } from "@automovie/render";
import type { JSX } from "react";

import type { AutoMovieViewerDisplay } from "../../display/AutoMovieViewerDisplay";
import type { IAutoMovieViewerInspectorReports } from "../../inspector/IAutoMovieViewerInspectorReports";
import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import { INSPECTOR_REPORTS } from "../inspection/INSPECTOR_REPORTS";
import { useInspectorReport } from "./useInspectorReport";

/**
 * What the picture does not show: detail the device cannot give, samples that are
 * still drawn, the other shots
 * of a transition, a trail that is still sampled, work of the scene that needs a
 * renderer the page lacks, and labels left out.
 */
export function InspectorPictureNotes(
  props: IInspectorPictureNotesProps,
): JSX.Element {
  const drawing: AutoMovieViewerDisplay.IDrawingSize | null =
    useInspectorReport(props.reports, INSPECTOR_REPORTS.drawing);
  const precision: IAutoMovieViewerInspectorScene.IPrecision | null =
    useInspectorReport(props.reports, INSPECTOR_REPORTS.precision);
  const labels: IAutoMovieViewerInspectorScene.ILabels = useInspectorReport(
    props.reports,
    INSPECTOR_REPORTS.labels,
  );
  const sampling: boolean = useInspectorReport(
    props.reports,
    INSPECTOR_REPORTS.sampling,
  );
  const alone: string | null = useInspectorReport(
    props.reports,
    INSPECTOR_REPORTS.alone,
  );
  const unprepared: readonly string[] = useInspectorReport(
    props.reports,
    INSPECTOR_REPORTS.unprepared,
  );
  return (
    <>
      {drawing === null || drawing.wanted === null ? null : (
        <p role="status">
          Drawn at {drawing.device.width} × {drawing.device.height} of{" "}
          {drawing.wanted.width} × {drawing.wanted.height} pixels, the most the
          graphics device gives.
        </p>
      )}
      {precision === null ||
      precision.side.drawn === precision.side.asked ? null : (
        <p role="status">
          Drawn with {precision.side.drawn} of {precision.side.asked} samples per
          side of a pixel, the most the graphics device gives.
        </p>
      )}
      {precision?.status !== "drawing" || precision.moments === null ? null : (
        <p role="status">
          Drawing sample {precision.moments.drawn} of {precision.moments.of} of
          the shutter and the lens.
        </p>
      )}
      {alone === null ? null : (
        <p role="status">
          The film mixes several shots here. This picture shows {alone} alone.
        </p>
      )}
      {sampling ? (
        <p role="status">The motion trail is being sampled.</p>
      ) : null}
      {unprepared.length === 0 ? null : (
        <p role="status">
          Not drawn without a WebGL renderer: {unprepared.join(", ")}
        </p>
      )}
      {labels.dropped === 0 ? null : (
        <details>
          <summary>
            {labels.dropped} requested labels omitted from the picture
          </summary>
          <ul>
            {labels.droppedLabels.map(
              (
                { path, reason }: IAutoMovieInspectionDroppedLabel,
                index: number,
              ): JSX.Element => (
                <li key={index}>
                  {path || "(root)"}:{" "}
                  {AutoMovieRenderInspection.describeDroppedLabel(reason)}
                </li>
              ),
            )}
          </ul>
        </details>
      )}
    </>
  );
}

interface IInspectorPictureNotesProps {
  /** The subject's reports. */
  readonly reports: IAutoMovieViewerInspectorReports;
}
