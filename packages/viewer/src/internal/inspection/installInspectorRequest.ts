import type {
  IAutoMovieCapturePlanRequest,
  IAutoMovieMark,
} from "@automovie/interface";
import {
  AutoMovieRenderDraw,
  type IAutoMovieRenderDrawScene,
} from "@automovie/render";

import type { IInspectorLive } from "./IInspectorLive";
import { inspectInspectorRequest } from "./inspectInspectorRequest";

/**
 * Install a request's inspection on the mount's subject.
 *
 * The inspection carries the placed second's marks. When the scene refuses it,
 * the applied request is installed again, without the refused trail marks, so
 * the preceding inspection stays in force, and the refusal goes to `refused`.
 *
 * @param props The mount's live state, the request, the placed second, its
 *   trail marks and the refusal handler.
 * @returns Whether the request's own inspection was installed.
 */
export function installInspectorRequest(
  props: IInstallInspectorRequestProps,
): boolean {
  const { now }: typeof props = props;
  const readMarks: typeof now.readMarks =
    props.request.inspection === now.applied.inspection
      ? now.readMarks
      : AutoMovieRenderDraw.prepareInspectionMarks(
          now.instance,
          props.request.inspection,
          props.reportMarkFindings,
        );
  const marks: readonly IAutoMovieMark[] | undefined = props.reinstall
    ? now.supplied
    : readMarks?.(props.seconds);
  function install(
    request: IAutoMovieCapturePlanRequest,
    supplied: readonly IAutoMovieMark[] | undefined,
    trailMarks?: readonly IAutoMovieMark[],
  ): void {
    now.inspection = inspectInspectorRequest({
      instance: now.instance,
      renderer: now.renderer,
      request,
      marks:
        trailMarks === undefined
          ? supplied
          : [...(supplied ?? []), ...trailMarks],
    });
    now.supplied = supplied;
  }
  try {
    install(props.request, marks, props.trailMarks);
    now.readMarks = readMarks;
    return true;
  } catch (error) {
    const shared: boolean =
      readMarks === now.readMarks ||
      (now.instance.prepareMarks === undefined && marks !== undefined);
    install(now.applied, shared ? marks : now.readMarks?.(props.seconds));
    props.refused(error);
    return false;
  }
}

interface IInstallInspectorRequestProps {
  /**
   * The mount's live state, whose inspection this replaces.
   */
  now: Pick<
    IInspectorLive,
    "instance" | "renderer" | "applied" | "readMarks" | "inspection" | "supplied"
  >;

  /**
   * The request to install.
   */
  request: IAutoMovieCapturePlanRequest;

  /**
   * The placed second, whose marks the inspection draws.
   */
  seconds: number;

  /** World trail marks at the same settled second. */
  trailMarks?: readonly IAutoMovieMark[];

  /** Observe original mark failures alongside the marks that were placed. */
  reportMarkFindings?: IAutoMovieRenderDrawScene.MarkReporter;

  /** Reinstall after picking from the same picture without reading a second time. */
  reinstall?: boolean;

  /**
   * Told the refusal's error when the request is refused.
   */
  refused: (error: unknown) => void;
}
