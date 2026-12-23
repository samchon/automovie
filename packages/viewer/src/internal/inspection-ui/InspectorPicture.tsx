import type {
  IAutoMovieCapturePlanRequest,
  IAutoMovieInspectionPass,
} from "@automovie/interface";
import { useState, type JSX, type RefObject } from "react";

import type { AutoMovieViewerInspector } from "../../inspector/AutoMovieViewerInspector";
import type { IAutoMovieViewerInspectorPanel } from "../../inspector/IAutoMovieViewerInspectorPanel";
import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import { INSPECTOR_REPORTS } from "../inspection/INSPECTOR_REPORTS";
import { InspectorLabels } from "./InspectorLabels";
import { InspectorPictureFrame } from "./InspectorPictureFrame";
import { describeInspectorCommand } from "./describeInspectorCommand";
import { useInspectorReport } from "./useInspectorReport";

/**
 * The canvas with the labels, the picked points and the captions of its pictures
 * over it. Before a subject is ready the canvas has no shape to keep, so it
 * fills the place it has.
 *
 * The canvas keeps the shape of one picture. Several share its area, and a
 * caption shows one of them alone until all are asked for again.
 */
export function InspectorPicture(props: IInspectorPictureProps): JSX.Element {
  const { facts, reports, request, commands, dispatch }: typeof props.context =
    props.context;
  const failed: boolean =
    useInspectorReport(reports, INSPECTOR_REPORTS.error) !== null;
  const { pictures }: IAutoMovieViewerInspectorScene.IPictures =
    useInspectorReport(reports, INSPECTOR_REPORTS.pictures);
  // The pictures one of them was taken from.
  const [all, keep] = useState<IPictureLists | null>(null);
  const alone: boolean = request.views.length * request.passes.length === 1;
  if (!alone && all !== null) keep(null);
  function show({ views, passes }: IPictureLists): void {
    dispatch({
      type: "edit",
      edits: [
        { type: "set", field: "views", value: views },
        { type: "set", field: "passes", value: passes },
      ],
    });
  }
  function describe(view: string, pass: string): string {
    const known: IAutoMovieInspectionPass | undefined = facts?.passes.find(
      ({ id }: IAutoMovieInspectionPass): boolean => id === pass,
    );
    return `${view} · ${known?.label ?? pass}`;
  }
  return (
    <>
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
        {pictures.length > 1 ? (
          pictures.map(
            (picture: IAutoMovieViewerInspectorScene.IPicture): JSX.Element => (
              <InspectorPictureFrame
                key={`${picture.view} ${picture.pass}`}
                picture={picture}
                caption={describe(picture.view, picture.pass)}
                picks={request.inspection.pick}
                show={(): void => {
                  keep({ views: request.views, passes: request.passes });
                  show({ views: [picture.view], passes: [picture.pass] });
                }}
              />
            ),
          )
        ) : (
          <InspectorPictureFrame
            picture={null}
            caption={describe(
              request.views.join("; "),
              request.passes.join(", "),
            )}
            picks={request.inspection.pick}
            show={(): void => {}}
          />
        )}
      </div>
      {alone && all !== null ? (
        <button type="button" onClick={(): void => show(all)}>
          show all {all.views.length * all.passes.length} pictures again
        </button>
      ) : null}
    </>
  );
}

/** The lists that name a request's pictures. */
type IPictureLists = Pick<IAutoMovieCapturePlanRequest, "views" | "passes">;

interface IInspectorPictureProps {
  /** The canvas drawn on. */
  readonly canvas: RefObject<HTMLCanvasElement | null>;

  /** The inspector's state. */
  readonly context: IAutoMovieViewerInspectorPanel.IContext;

  /** Whether a subject is chosen, so a picture will come. */
  readonly expected: boolean;
}
