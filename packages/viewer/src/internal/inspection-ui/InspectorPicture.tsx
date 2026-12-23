import type { JSX, RefObject } from "react";

import type { IAutoMovieViewerInspectorPanel } from "../../inspector/IAutoMovieViewerInspectorPanel";
import type { AutoMovieViewerInspector } from "../../inspector/AutoMovieViewerInspector";
import { INSPECTOR_REPORTS } from "../inspection/INSPECTOR_REPORTS";
import { InspectorLabels } from "./InspectorLabels";
import { describeInspectorCommand } from "./describeInspectorCommand";
import { useInspectorReport } from "./useInspectorReport";

/**
 * The canvas with the labels and the picked points over it. Before a subject is
 * ready the canvas has no shape to keep, so it fills the place it has.
 */
export function InspectorPicture(props: IInspectorPictureProps): JSX.Element {
  const { facts, reports, request, commands }: typeof props.context =
    props.context;
  const failed: boolean =
    useInspectorReport(reports, INSPECTOR_REPORTS.error) !== null;
  return (
    <div className="am-picture">
      <canvas
        ref={props.canvas}
        className="am-canvas"
        data-empty={facts === null ? "" : undefined}
        tabIndex={0}
        role="application"
        aria-label={`The inspected picture. ${commands
          .filter(
            ({ keys }: AutoMovieViewerInspector.ICommand): boolean =>
              keys.length !== 0,
          )
          .map(describeInspectorCommand)
          .join(", ")}`}
        style={
          facts === null
            ? undefined
            : { aspectRatio: `${facts.width} / ${facts.height}` }
        }
      />
      {facts === null && !failed && props.expected ? (
        <p role="status" className="am-loading">
          loading
        </p>
      ) : null}
      <InspectorLabels reports={reports} />
      {request.inspection.pick.map(
        ({ u, v }, index: number): JSX.Element => (
          <span
            key={index}
            className="am-pick"
            role="img"
            aria-label={`Picked point ${index + 1}, u ${u}, v ${v}`}
            style={{ left: `${u * 100}%`, top: `${v * 100}%` }}
          >
            {index + 1}
          </span>
        ),
      )}
    </div>
  );
}

interface IInspectorPictureProps {
  /** The canvas drawn on. */
  readonly canvas: RefObject<HTMLCanvasElement | null>;

  /** The inspector's state. */
  readonly context: IAutoMovieViewerInspectorPanel.IContext;

  /** Whether a subject is chosen, so a picture will come. */
  readonly expected: boolean;
}
