import { AutoMovieGeometryText } from "@automovie/geometry";
import type {
  IAutoMovieCaptureCellComparison,
  IAutoMovieCaptureCellRecord,
  IAutoMovieCaptureComparison,
  IAutoMovieInspectionDiagnostics,
} from "@automovie/interface";

/** Compare named source inputs without using them to promote a pixel verdict. */
export function compareCaptureInspection(
  old: IAutoMovieCaptureCellRecord | null,
  now: IAutoMovieCaptureCellRecord | null,
  ambiguous: boolean,
  decision: IAutoMovieCaptureCellComparison,
  final: IAutoMovieCaptureCellComparison,
): IAutoMovieCaptureComparison.ICell {
  function pixels(): IAutoMovieCaptureComparison.ICell["pixels"] {
    if (ambiguous) return "ambiguous";
    if (old === null || now === null) return "missing";
    if (!old.success || !now.success) return "failed";
    if (decision.state === "unmatched") return "camera";
    if (final.state === "unmatched") return "raster";
    if (final.mode === "side-by-side")
      return old.backend === null || now.backend === null
        ? "unknown-backend"
        : "backend";
    return final.changed === 0 ? "unchanged" : "changed";
  }
  const before: IAutoMovieCaptureCellRecord.IInspection | undefined =
    old?.success === true ? old.inspection : undefined;
  const after: IAutoMovieCaptureCellRecord.IInspection | undefined =
    now?.success === true ? now.inspection : undefined;
  const left: IAutoMovieInspectionDiagnostics.IModel | undefined = before?.model;
  const right: IAutoMovieInspectionDiagnostics.IModel | undefined = after?.model;
  const parts: IAutoMovieCaptureComparison.IChange[] = [];
  function compare(): IAutoMovieCaptureComparison.ICell["model"] {
    if (left === undefined || right === undefined) return "missing";
    if (before?.scope !== after?.scope) return "different-scope";
    const earlier: Map<string, IAutoMovieInspectionDiagnostics.IPart> = new Map();
    for (const part of left.parts) earlier.set(part.path, part);
    let partial: boolean = earlier.size === 0;
    for (const { path, inputs } of right.parts) {
      const previous: IAutoMovieInspectionDiagnostics.IPart | undefined =
        earlier.get(path);
      if (previous === undefined) {
        partial = true;
        parts.push({ path, missing: "earlier", changed: [], unknown: [] });
        continue;
      }
      earlier.delete(path);
      const changed: string[] = [];
      const unknown: string[] = [];
      const names: string[] = Object.keys(inputs);
      for (const key of names)
        if (
          !Object.hasOwn(previous.inputs, key) ||
          inputs[key] === null ||
          previous.inputs[key] === null
        )
          unknown.push(key);
        else if (inputs[key] !== previous.inputs[key]) changed.push(key);
      for (const key of Object.keys(previous.inputs))
        if (!Object.hasOwn(inputs, key)) unknown.push(key);
      if (unknown.length !== 0 || names.length === 0) partial = true;
      if (changed.length !== 0 || unknown.length !== 0 || names.length === 0) {
        changed.sort(AutoMovieGeometryText.compareCodeUnits);
        unknown.sort(AutoMovieGeometryText.compareCodeUnits);
        parts.push({ path, missing: null, changed, unknown });
      }
    }
    for (const path of earlier.keys())
      parts.push({ path, missing: "current", changed: [], unknown: [] });
    parts.sort(
      (
        a: IAutoMovieCaptureComparison.IChange,
        b: IAutoMovieCaptureComparison.IChange,
      ): number =>
        AutoMovieGeometryText.compareCodeUnits(a.path, b.path),
    );
    if (partial || earlier.size !== 0) return "partial";
    return parts.length === 0 && left.pose === right.pose
      ? "unchanged"
      : "changed";
  }
  return {
    pixels: pixels(),
    earlierPose: left?.pose ?? null,
    currentPose: right?.pose ?? null,
    lighting:
      left?.lighting === undefined || right?.lighting === undefined ||
      before?.scope !== after?.scope
        ? "unknown"
        : left.lighting === right.lighting
          ? "unchanged"
          : "changed",
    model: compare(),
    parts,
  };
}
