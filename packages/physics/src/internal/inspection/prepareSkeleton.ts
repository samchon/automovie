import { AutoMovieGeometryRigidTransform as Rigid } from "@automovie/geometry";
import type {
  IAutoMovieCompilerInspection,
  IAutoMovieConstraintError,
  IAutoMovieMark,
  IAutoMoviePhysicalFrame,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { placementError } from "./placementError";

export const prepareSkeleton: IAutoMovieCompilerInspection["skeleton"] = (
  bodies,
) => {
  const ids: Set<string> = new Set();
  for (const { id, profile } of bodies) {
    const names: Set<string> = new Set(
      profile.segments.map((item) => item.bone),
    );
    if (ids.has(id) || names.size !== profile.segments.length ||
        profile.joints.some((joint) => !names.has(joint.child) || !names.has(joint.parent)))
      return { success: false, value: null, errors: [
        placementError(id, null, "unique bodies and segments with resolved joints"),
      ] };
    ids.add(id);
  }
  const plans = bodies.map(({ id, profile }) => ({
    id, bones: profile.segments.map(({ bone }) => bone),
    joints: structuredClone(profile.joints.map((
      { parent, child, parentFrame, childFrame },
    ) =>
      ({ parent, child, parentFrame, childFrame }))),
  }));
  function read(frame: IAutoMoviePhysicalFrame):
    IAutoMovieResult<readonly IAutoMovieMark[], IAutoMovieConstraintError, null> {
    const marks: IAutoMovieMark[] = [];
    for (const { id, bones, joints } of plans) {
      const states = frame.bodies[id];
      if (!states || bones.some((name) => !Object.hasOwn(states, name)))
        return { success: false, value: null, errors: [placementError(id, frame.time, "a complete placed frame")] };
      const points: number[] = [];
      const segments: number[] = [];
      function append(out: number[], p: IAutoMovieVector3): void {
        out.push(p.x, p.y, p.z);
      }
      for (const { parent, child, parentFrame, childFrame } of joints) {
        const a = states[parent]!;
        const b = states[child]!;
        const p = Rigid.preparePoint(a)(parentFrame.position);
        const q = Rigid.preparePoint(b)(childFrame.position);
        append(points, p);
        append(points, q);
        append(segments, a.position);
        append(segments, p);
        append(segments, q);
        append(segments, b.position);
      }
      if (!joints.length)
        for (const bone of bones) append(points, states[bone]!.position);
      if (points.length) marks.push({ kind: "joint", path: id + "/joint", label: id,
        color: 0xffcc00, shape: { type: "points", points }, flagged: false, anchor: null });
      if (segments.length) marks.push({ kind: "bone", path: id + "/bone", label: id,
        color: 0xffffff, shape: { type: "segments", points: segments }, flagged: false, anchor: null });
    }
    return { success: true, value: marks };
  }
  return {
    success: true,
    value: { read, batch: (frames) => frames.map(read) },
  };
};
