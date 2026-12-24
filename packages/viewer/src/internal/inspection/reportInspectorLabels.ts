import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import type { IInspectorCell } from "./IInspectorCell";
import type { IInspectorLive } from "./IInspectorLive";
import { joinInspectorLegends } from "./joinInspectorLegends";

/**
 * Report the legend and the labels of the painted pictures: while paused, those
 * of every picture together, each label at its place on the canvas; while
 * playing, no labels, cleared once when the pictures had some.
 */
export function reportInspectorLabels(
  props: IReportInspectorLabelsProps,
): void {
  const { now, report }: typeof props = props;
  if (!props.playing) {
    const written: IWritten[] = now.cells.flatMap(
      ({ left, top, written: text }: IReportedCell): IWritten[] =>
        text === null ? [] : [{ left, top, ...text }],
    );
    report.legend(joinInspectorLegends(written.map(({ legend }) => legend)));
    report.labels({
      labels: written.flatMap(({ left, top, labels }: IWritten): ILabel[] =>
        labels.labels.map(
          (label: ILabel): ILabel => ({
            ...label,
            left: label.left + left,
            top: label.top + top,
            glyphs: {
              ...label.glyphs,
              left: label.glyphs.left + left,
              top: label.glyphs.top + top,
            },
          }),
        ),
      ),
      dropped: written.reduce(
        (sum: number, { labels }: IWritten): number => sum + labels.dropped,
        0,
      ),
      droppedLabels: written.flatMap(({ labels }) => labels.droppedLabels),
    });
    now.labelled = true;
  } else if (now.labelled) {
    report.labels({ labels: [], dropped: 0, droppedLabels: [] });
    now.labelled = false;
  }
}

interface IReportInspectorLabelsProps {
  /** The mount's pictures, and whether labels are shown, which this keeps. */
  now: Pick<IInspectorLive, "labelled"> & {
    readonly cells: readonly IReportedCell[];
  };

  /**
   * Where the mount reports.
   */
  report: Pick<IAutoMovieViewerInspectorScene.IReport, "legend" | "labels">;

  /**
   * Whether the playhead is playing.
   */
  playing: boolean;
}

type IReportedCell = Pick<IInspectorCell, "left" | "top" | "written">;

type ILabel = IAutoMovieViewerInspectorScene.ILabel;

/** The text of a picture with the picture's corner. */
interface IWritten extends NonNullable<IInspectorCell["written"]> {
  readonly left: number;
  readonly top: number;
}
