import type {
  IAutoMovieCaptureResolution,
  IAutoMovieInspectionColorAssignment,
  IAutoMovieInspectionView,
  IAutoMovieResolveCapturePatternsProps,
} from "@automovie/interface";

import { AutoMovieRenderInspectionRequest } from "../../scene/AutoMovieRenderInspectionRequest";
import { identifyInspectionPath } from "../../scene/inspection/internal/identifyInspectionPath";
import { matchInspectionIdentity } from "../../scene/inspection/internal/matchInspectionIdentity";

/*
 * Resolve every pattern a cell's request and view carry against the paths a
 * drawn scene holds: the `parts`, `hide`, `label` and `color` patterns in that
 * order and as written, then the view's focus pattern.
 *
 * `paths` are the scene's object paths and the paths of the marks it draws, in
 * the scene's order; a repeated path counts once. Each pattern is matched by
 * the inspection core's own rule, so it resolves exactly as the inspection
 * applied it, by a path or by the identity path `aliases` gives it, and lists
 * only its topmost matched paths, a path whose ancestor it also matched being
 * counted but not listed.
 *
 * ```ts
 * resolveCapturePatterns({
 *   paths: ["hero", "hero/arm", "lamp"],
 *   request,
 *   view: "front@focus=hero",
 * });
 * // [{ role: "focus", pattern: "hero", paths: ["hero"], count: 2 }, ...]
 * ```
 */
export function resolveCapturePatterns(
  props: IAutoMovieResolveCapturePatternsProps,
): IAutoMovieCaptureResolution[] {
  const paths: string[] = [...new Set(props.paths)];
  const identities: Map<string, string> = new Map(
    paths.map((path: string): [string, string] => [
      path,
      props.aliases === undefined
        ? path
        : identifyInspectionPath(path, (prefix: string): string | undefined =>
            props.aliases!.get(prefix),
          ),
    ]),
  );
  const view: IAutoMovieInspectionView = AutoMovieRenderInspectionRequest.parseView(
    props.view,
  );
  const patterns: [IAutoMovieCaptureResolution["role"], string][] = [
    ...props.request.parts.map((pattern: string): ["parts", string] => [
      "parts",
      pattern,
    ]),
    ...props.request.hide.map((pattern: string): ["hide", string] => [
      "hide",
      pattern,
    ]),
    ...props.request.label.map((pattern: string): ["label", string] => [
      "label",
      pattern,
    ]),
    ...props.request.color.map(
      (entry: IAutoMovieInspectionColorAssignment): ["color", string] => [
        "color",
        entry.pattern,
      ],
    ),
    ...focusPatterns(view),
  ];
  return patterns.map(
    ([role, pattern]: [
      IAutoMovieCaptureResolution["role"],
      string,
    ]): IAutoMovieCaptureResolution => {
      const matched: string[] = paths.filter((path: string): boolean =>
        matchInspectionIdentity(path, identities.get(path)!, pattern),
      );
      const reached: Set<string> = new Set(matched);

      // A path is listed when none of its ancestors matched too.
      const topmost: string[] = matched.filter((path: string): boolean => {
        const names: string[] = path.split("/");
        for (let depth: number = 1; depth < names.length; depth++)
          if (reached.has(names.slice(0, depth).join("/"))) return false;
        return true;
      });
      return { role, pattern, paths: topmost, count: matched.length };
    },
  );
}

/*
 * The focus pattern a named view carries, as a one-entry list or none.
 */
function focusPatterns(view: IAutoMovieInspectionView): ["focus", string][] {
  if (view.type === "named" && view.focus?.type === "pattern")
    return [["focus", view.focus.pattern]];
  return [];
}
