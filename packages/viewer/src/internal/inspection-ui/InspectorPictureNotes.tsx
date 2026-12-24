import type {
  IAutoMovieCapturePlanRequest,
  IAutoMovieInspectionDroppedLabel,
} from "@automovie/interface";
import { AutoMovieRenderInspection } from "@automovie/render";
import type { JSX } from "react";

import type { AutoMovieViewerDisplay } from "../../display/AutoMovieViewerDisplay";
import type { IAutoMovieViewerInspectorReports } from "../../inspector/IAutoMovieViewerInspectorReports";
import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import { INSPECTOR_REPORTS } from "../inspection/INSPECTOR_REPORTS";
import { listUndrawnInspectorParts } from "../inspection/listUndrawnInspectorParts";
import { useInspectorReport } from "./useInspectorReport";

/**
 * What the pictures do not show: what only a capture of the request draws, detail
 * the device cannot give, samples that are still drawn, the other shots of a
 * transition, a trail that is still sampled, work of the scene that needs a
 * renderer the page lacks, bodies a pass has no picture of, and labels left out.
 */
export function InspectorPictureNotes(
  props: IInspectorPictureNotesProps,
): JSX.Element {
  const drawing: AutoMovieViewerDisplay.IDrawingSize | null =
    useInspectorReport(props.reports, INSPECTOR_REPORTS.drawing);
  const precision: IAutoMovieViewerInspectorScene.IPrecision | null =
    useInspectorReport(props.reports, INSPECTOR_REPORTS.precision);
  const { missing, pictures }: IAutoMovieViewerInspectorScene.IPictures =
    useInspectorReport(props.reports, INSPECTOR_REPORTS.pictures);
  const undrawn: string[] = [
    ...(missing === 0
      ? []
      : [`${missing} more picture${missing === 1 ? "" : "s"}`]),
    ...listUndrawnInspectorParts(props.request),
  ];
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
      {undrawn.length === 0 ? null : (
        <p role="status">
          Drawn by a capture of this request only: {undrawn.join(", ")}.
        </p>
      )}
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
      {[...new Set(pictures.map(({ pass }: Picture): string => pass))].map(
        (pass: string): JSX.Element | null => {
          const paths: string[] = [
            ...new Set(
              pictures.flatMap(
                (picture: Picture): readonly string[] =>
                  picture.pass === pass ? (picture.undrawn ?? []) : [],
              ),
            ),
          ];
          return paths.length === 0 ? null : (
            <details key={pass}>
              <summary>
                {paths.length === 1 ? "1 body" : `${paths.length} bodies`}{" "}
                without a picture in {pass}
              </summary>
              <ul>
                {paths.map(
                  (path: string): JSX.Element => (
                    <li key={path}>{path}</li>
                  ),
                )}
              </ul>
            </details>
          );
        },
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

type Picture = IAutoMovieViewerInspectorScene.IPicture;

interface IInspectorPictureNotesProps {
  /** The subject's reports. */
  readonly reports: IAutoMovieViewerInspectorReports;

  /** The request in force. */
  readonly request: IAutoMovieCapturePlanRequest;
}
