import type { IAutoMovieMotionHumanPosture, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieEngineVector3 } from "@automovie/engine";

/*
 * Copy original demands and apply one world-metre displacement per goal.
 */
export function humanPostureRawTranslated(
  source: IAutoMovieMotionHumanPosture,
  root: IAutoMovieVector3,
): IAutoMovieMotionHumanPosture {
  const out: IAutoMovieMotionHumanPosture = structuredClone(source);
  const delta: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(root, source.root);
  out.root = { ...root };
  const shifted: object[] = [];
  for (const goal of Object.values(out.limbs)) {
    if (goal === undefined || goal.on !== undefined || shifted.includes(goal))
      continue;
    if (!shifted.includes(goal)) shifted.push(goal);
    goal.point = AutoMovieEngineVector3.add(goal.point, delta);
    goal.bend = AutoMovieEngineVector3.add(goal.bend, delta);
  }
  for (const goal of Object.values(out.digits ?? {}))
    if (goal !== undefined && goal.on === undefined && !shifted.includes(goal)) {
      if (!shifted.includes(goal)) shifted.push(goal);
      goal.point = AutoMovieEngineVector3.add(goal.point, delta);
    }
  if (out.rotation !== undefined)
    out.rotation.about = AutoMovieEngineVector3.add(out.rotation.about, delta);
  return out;
}
