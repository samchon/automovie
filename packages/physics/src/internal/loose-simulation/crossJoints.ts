import { AutoMovieGeometryVectorsOperations } from "@automovie/geometry";

import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import type { IFindingReport } from "../findings/IFindingReport";
import type { ILooseGroup } from "./ILooseGroup";
import type { ILooseJoint } from "./ILooseJoint";
import type { ILooseRigid } from "./ILooseRigid";
import type { ILooseUnlink } from "./ILooseUnlink";
import { namesPart } from "./namesPart";
import { readLinkFrames } from "./readLinkFrames";

const { dot } = AutoMovieGeometryVectorsOperations;

/**
 * Find which joint each known cut of a loose part of joints opens, and when.
 *
 * A rigid link is the smallest piece of such a part, so what comes apart is the joint nearest to the cut, with the
 * whole chain at rest. How far off it is, is told where that is more than counts as met.
 */
export function crossJoints(
  report: IFindingReport,
  { bodies, changes, tolerance }: Pick<AutoMoviePhysicsLooseSimulation.IProps, "bodies" | "changes" | "tolerance">,
  { groups, joints, rigids }: { readonly groups: readonly ILooseGroup[]; readonly joints: readonly ILooseJoint[]; readonly rigids: readonly Pick<ILooseRigid, "link">[] },
): readonly ILooseUnlink[] {
  const restFrames: Map<number, readonly Float64Array[]> = new Map();
  return changes.flatMap((change): readonly ILooseUnlink[] => {
    if (change.type !== "cut") return [];
    return groups.flatMap(({ index, part, joint: first, joints: count }) => {
      if (count === 0 || !namesPart([change.part], part)) return [];
      const { rig } = bodies[index];
      let frames: readonly Float64Array[] | undefined = restFrames.get(index);
      if (!frames) {
        frames = readLinkFrames(
          rig,
          rig.coordinates.map(({ rest }) => rest),
        );
        restFrames.set(index, frames);
      }
      let best: { readonly joint: number; readonly far: number; readonly second: number } | null = null;
      for (let joint: number = first; joint < first + count; ++joint) {
        const [x, y, z]: Float64Array = frames[rigids[joints[joint].child].link];
        const own = measureCut(change, [x, y, z]);
        if (!best || own.far < best.far) best = { joint, ...own };
      }
      const { joint, far, second } = best!;
      const { statement } = change;
      const { id } = rig.links[rigids[joints[joint].child].link];
      if (far > tolerance.distance)
        report.tell("missed", [statement, far], "a cut through a joint", `Cut ${statement} goes past every joint of loose part ${part.loose} of body ${part.body} by ${far} metres or more. A link does not part by itself, so the joint of "${id}" opens, which is nearest.`, "Lead the cut through the joint, or divide the link into two.");
      return [{ joint, second, statement }];
    });
  });
}

/** Find where a place is nearest to the surface that a line sweeps, or to the line that states no way. */
function measureCut(
  { path, seconds, into }: Pick<AutoMoviePhysicsLooseSimulation.ICut, "path" | "seconds" | "into">,
  place: readonly number[],
): { readonly far: number; readonly second: number } {
  const deep: readonly number[] = into ? [into.x, into.y, into.z] : [0, 0, 0];
  let best: { readonly far: number; readonly second: number } = {
    far: Infinity,
    second: seconds[0],
  };
  for (let stretch: number = 0; stretch + 1 < seconds.length; ++stretch) {
    const [off, way]: readonly (readonly number[])[] = [
      place.map((value, axis) => value - path[3 * stretch + axis]),
      place.map(
        (_, axis) => path[3 * stretch + 3 + axis] - path[3 * stretch + axis],
      ),
    ];
    const [ww, wd, dd, ow, od]: readonly number[] = [
      dot(way, way),
      dot(way, deep),
      dot(deep, deep),
      dot(off, way),
      dot(off, deep),
    ];
    const flat: number = ww * dd - wd * wd;
    /** Shares along the line and along its way: the nearest inside, and the nearest of each of the four sides. */
    const shares: readonly (readonly [number, number])[] = [
      [(ow * dd - od * wd) / flat, (od * ww - ow * wd) / flat],
      ...[0, 1].flatMap((end): readonly (readonly [number, number])[] => [
        [keep((ow - end * wd) / ww), end],
        [end, dd > 0 ? keep((od - end * wd) / dd) : 0],
      ]),
    ];
    for (const [along, depth] of shares) {
      // Where both run along each other there is no nearest place inside, and the sides alone count.
      const inside: boolean = along >= 0 && along <= 1 && depth >= 0 && depth <= 1;
      if (!inside) continue;
      const rest: readonly number[] = off.map(
        (value, axis) => value - along * way[axis] - depth * deep[axis],
      );
      const far: number = Math.sqrt(dot(rest, rest));
      if (far < best.far)
        best = {
          far,
          second: seconds[stretch] + along * (seconds[stretch + 1] - seconds[stretch]),
        };
    }
  }
  return best;
}

function keep(share: number): number {
  return Math.min(1, Math.max(0, share));
}
