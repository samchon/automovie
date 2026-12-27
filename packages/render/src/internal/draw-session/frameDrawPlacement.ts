import type {
  IAutoMovieConstraintError,
  IAutoMovieDrawCall,
  IAutoMovieInspectionViewNamed,
} from "@automovie/interface";

import type { IAutoMovieRenderInspectionHandle } from "../../scene/inspection/IAutoMovieRenderInspectionHandle";
import type { IAutoMovieRenderViewerSubjectBounds } from "../../scene/viewer/IAutoMovieRenderViewerSubjectBounds";
import { describeMissedFocus } from "../inspection-identity/describeMissedFocus";
import type { IDrawFraming } from "./IDrawFraming";
import type { IDrawPlacement } from "./IDrawPlacement";
import { inspectDrawPlacement } from "./inspectDrawPlacement";
import { uniteSubjectBounds } from "./uniteSubjectBounds";

/**
 * The framing box of a fitted view over the call's seconds: each framing
 * second placed and inspected, and the union of what the inspection leaves
 * drawn, or its focus, measured once per view text, selection and span of
 * seconds. A focus that frames nothing at any of them is told to `onFindings`, and
 * the box then holds all that is left drawn.
 */
export async function frameDrawPlacement(
  placement: IDrawPlacement,
  call: IAutoMovieDrawCall,
  view: IAutoMovieInspectionViewNamed,
  onFindings?: (findings: readonly IAutoMovieConstraintError[]) => void,
): Promise<IAutoMovieRenderViewerSubjectBounds | null> {
  function same<T>(left: readonly T[], right: readonly T[]): boolean {
    return (
      left.length === right.length &&
      left.every((value: T, i: number): boolean => value === right[i])
    );
  }
  const request: IAutoMovieDrawCall["request"] = call.request;
  function sameSelection(framing: IDrawFraming): boolean {
    return (
      framing.request.surface === request.surface &&
      framing.request.reach === request.reach &&
      framing.request.ticks === request.ticks &&
      same(framing.request.parts, request.parts) &&
      same(framing.request.hide, request.hide) &&
      same(framing.request.marks, request.marks) &&
      same(framing.request.trail, request.trail)
    );
  }
  function tell(framing: IDrawFraming): IDrawFraming["bounds"] {
    if (framing.findings.length !== 0) onFindings?.(framing.findings);
    return framing.bounds;
  }
  if (call.framing?.type === "reuse") {
    const prepared: IDrawPlacement["previewFraming"] = placement.previewFraming;
    if (prepared?.view !== call.view ||
        prepared.clock !== call.framing.clock ||
        !sameSelection(prepared.framing))
      throw new Error(`No prepared preview framing matches ${call.view}`);
    return tell(prepared.framing);
  }
  const framings: IDrawFraming[] = placement.framings.get(call.view) ?? [];
  if (call.framing === undefined) {
    const known: IDrawFraming | undefined = framings.find(
      (framing: IDrawFraming): boolean =>
        sameSelection(framing) && same(framing.frame, call.frame),
    );
    if (known !== undefined) return tell(known);
  }
  let union: IAutoMovieRenderViewerSubjectBounds | null = null;
  let whole: IAutoMovieRenderViewerSubjectBounds | null = null;
  for (const seconds of call.frame) {
    const handle: IAutoMovieRenderInspectionHandle = await inspectDrawPlacement(
      placement,
      call.request,
      seconds,
    );
    const box: IAutoMovieRenderViewerSubjectBounds | null = handle.bounds(
      view.focus,
    );
    union = uniteSubjectBounds(union, box);
    if (view.focus !== null && union === null)
      whole = uniteSubjectBounds(whole, handle.bounds());
  }
  const framing: IDrawFraming = {
    request: {
      parts: [...request.parts],
      hide: [...request.hide],
      surface: request.surface,
      marks: [...request.marks],
      trail: [...request.trail],
      reach: request.reach,
      ticks: request.ticks,
    },
    frame: [...call.frame],
    bounds: union ?? whole,
    findings:
      view.focus === null || union !== null
        ? []
        : [describeMissedFocus(call.view)],
  };
  if (call.framing?.type === "prepare")
    placement.previewFraming =
      { view: call.view, clock: call.framing.clock, framing };
  else {
    if (view.follow) framings.length = 0;
    framings.push(framing);
    placement.framings.set(call.view, framings);
  }
  return tell(framing);
}
