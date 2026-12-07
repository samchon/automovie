import type { IAutoMovieInspectionLegendEntry } from "@automovie/interface";
import type {
  IAutoMovieRenderDrawScene,
  IAutoMovieRenderInspectionHandle,
} from "@automovie/render";
import type * as THREE from "three";

import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import type { IInspectorLive } from "./IInspectorLive";
import { placeInspectorLabels } from "./placeInspectorLabels";

/**
 * Report a painted picture's legend and labels: while paused, the inspection's
 * legend with the witness legend and the labels placed on the picture's pixels;
 * while playing, no labels, cleared once when the picture had some.
 */
export function reportInspectorLabels(
  props: IReportInspectorLabelsProps,
): void {
  const { now, report }: typeof props = props;
  if (!props.playing) {
    report.legend([...now.inspection.legend, ...props.diagnosticLegend]);
    report.labels(
      placeInspectorLabels({
        inspection: now.inspection,
        camera: props.camera,
        raster: now.instance,
        shown: now.size!,
      }),
    );
    now.labelled = true;
  } else if (now.labelled) {
    report.labels({ labels: [], lineHeight: 0, dropped: 0, droppedLabels: [] });
    now.labelled = false;
  }
}

interface IReportInspectorLabelsProps {
  /**
   * The mount's live state, whose `labelled` flag this keeps.
   */
  now: IReportInspectorLabelsMount;

  /**
   * Where the mount reports.
   */
  report: IAutoMovieViewerInspectorScene.IReport;

  /**
   * The camera the picture was drawn through.
   */
  camera: THREE.Camera;

  /**
   * The witness cubes' legend of this picture.
   */
  diagnosticLegend: readonly IAutoMovieInspectionLegendEntry[];

  /**
   * Whether the playhead is playing.
   */
  playing: boolean;
}

/** The part of a mount `reportInspectorLabels` reads and keeps. */
interface IReportInspectorLabelsMount extends Pick<
  IInspectorLive,
  "size" | "labelled"
> {
  /** The inspection in force, whose legend and labels are reported. */
  readonly inspection: Pick<IAutoMovieRenderInspectionHandle, "legend" | "labels">;

  /** The subject, whose raster the labels are placed on. */
  readonly instance: Pick<IAutoMovieRenderDrawScene, "width" | "height">;
}
