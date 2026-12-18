import type { IAutoMovieScheduleCue } from "@automovie/interface";

import { toHumanMotionError } from "../human-refusal-diagnostics/toHumanMotionError";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";

/**
 * Record, once, that an instant names a dialogue line's cue by its place
 * across the scene.
 *
 * A dialogue track places each named line's instants twice, the scene-wide
 * name and right after it the line's own, `${id}/${event}`. A reference by the
 * scene-wide name and an index still resolves, but it moves to another line
 * as soon as an earlier line gains or loses that cue, so it is reported with
 * the line's own name to use instead.
 *
 * @param self The performance whose findings record the warning.
 * @param of The cue track.
 * @param track Its placed cues.
 * @param found The cue the reference resolved to.
 * @param index The reference's index among the scene-wide cues of its name.
 */
export function noteSceneWideLineInstant(
  self: IHumanPerformanceState,
  of: string,
  track: readonly IAutoMovieScheduleCue[],
  found: IAutoMovieScheduleCue,
  index: number,
): void {
  const { name } = found;
  if (!LINE_INSTANTS.has(name)) return;
  const suffix: string = `/${name}`;
  if (!track.some((cue: IAutoMovieScheduleCue): boolean => cue.name.endsWith(suffix)))
    return;
  const value: string = `${of} ${name} (index ${index})`;
  const diagnostics = self.diagnostics;
  if (diagnostics === undefined) return;
  if (diagnostics.some((finding): boolean => finding.severity === "warning" && finding.axis === "event" && finding.value === value))
    return;
  const at: number = track.indexOf(found);
  const twin: IAutoMovieScheduleCue | undefined = track[at + 1];
  const id: string | undefined =
    twin !== undefined && twin.time === found.time && twin.name.endsWith(suffix)
      ? twin.name.slice(0, -suffix.length)
      : undefined;
  diagnostics.push(toHumanMotionError(
    {
      kind: "parameter",
      axis: "event",
      value,
      reason: `${of}'s ${name} number ${index} is counted across the scene, so it moves to another line when an earlier line gains or loses a ${name}`,
      fix: id === undefined
        ? `give the line an id and name its instant as \`\${lineId}/${name}\`, or one of its marks as \`\${lineId}/mark/\${name}\``
        : `name it as "${id}/${name}" (index among that line's own), or a mark of the line as "${id}/mark/<name>"`,
    },
    found.time,
    undefined,
    "warning",
  ));
}

/** The instants a dialogue line places under a scene-wide name. */
const LINE_INSTANTS: ReadonlySet<string> = new Set([
  "lineStart",
  "accent",
  "phraseEnd",
  "lineEnd",
]);
