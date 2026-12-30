import type { AutoMoviePhysicsClearanceReading } from "../../services/AutoMoviePhysicsClearanceReading";
import { lowerSum } from "../clearance/lowerSum";
import { upperSum } from "../clearance/upperSum";
import type { IBoxTree } from "./IBoxTree";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseMeshSpan } from "./ILooseMeshSpan";
import type { ILoosePair } from "./ILoosePair";
import type { ILooseRoom } from "./ILooseRoom";
import type { ILooseWall } from "./ILooseWall";
import { boundLooseLinks } from "./boundLooseLinks";
import { buildBoxTree } from "./buildBoxTree";
import { findBoxes } from "./findBoxes";
import { placeLooseLinks } from "./placeLooseLinks";
import { readPairs } from "./readPairs";
import { readRoom } from "./readRoom";
import { refitBoxTree } from "./refitBoxTree";
import { wallOf } from "./wallOf";

/**
 * Read how far points of sheets and volumes are from solids, only where they may be nearer than some metres.
 *
 * Uses a persistent refitted solid AABB tree to skip far solids in O(log S)
 * per mesh point, and updates sparse or dense per-slot clearance memory using
 * the shared substep link poses.
 *
 * @param states Thirteen numbers for each rigid body.
 * @param near Metres beyond which nobody asks for a distance.
 * @param room What was read before. It is written.
 */
export function readWalls(
  one: ILooseCase,
  own: Pick<ILooseMeshSpan, "activePoints" | "walls" | "solidTreeCache">,
  places: Float64Array,
  states: Float64Array,
  second: number,
  near: number,
  room: ILooseRoom,
  sharedPoses?: Float64Array,
  sharedSolidBoxes?: Float64Array,
  sharedSolidTree?: IBoxTree | null,
): IWalls {
  const { links, solids, owners, radii, meshes } = one;
  if (!links || !meshes || solids.length === 0 || own.activePoints.length === 0)
    return { pairs: [], readings: [] };
  const poses: Float64Array = sharedPoses ??
    placeLooseLinks(one, places, states, second);
  const solidBoxes: Float64Array =
    sharedSolidBoxes ??
    boundLooseLinks(one, places, states, second, poses, solids.length);
  let solidTree: IBoxTree | null = sharedSolidTree ?? own.solidTreeCache.tree;
  if (solidTree === null) {
    solidTree = buildBoxTree(solidBoxes);
    own.solidTreeCache.tree = solidTree;
  } else if (sharedSolidTree === undefined) {
    refitBoxTree(solidTree, solidBoxes);
  }
  const here: Float64Array = new Float64Array(3);
  const box: Float64Array = new Float64Array(6);
  const close: ILoosePair[] = [];
  const solidCount: number = solids.length;
  const activePoints: Uint32Array = own.activePoints;
  const walls = own.walls;
  const kinds = meshes.kinds;
  const sparse = room.points;
  for (let i: number = 0; i < activePoints.length; ++i) {
    const point: number = activePoints[i]!;
    const px: number = places[3 * point]!;
    const py: number = places[3 * point + 1]!;
    const pz: number = places[3 * point + 2]!;
    const reach = upperSum(radii[point]!, near);
    box[0] = lowerSum(px, -reach);
    box[1] = lowerSum(py, -reach);
    box[2] = lowerSum(pz, -reach);
    box[3] = upperSum(px, reach);
    box[4] = upperSum(py, reach);
    box[5] = upperSum(pz, reach);
    const matter: number = owners[point]!;
    const matterBase: number = matter * solidCount;
    const pointBase: number = point * solidCount;
    const kind: number = kinds[point]!;
    for (const solid of findBoxes(solidTree, solidBoxes, box, 0)) {
      const whole: ILooseWall | undefined = walls.get(matterBase + solid);
      if (whole === undefined) continue;
      const slot: number = pointBase + solid;
      if (readRoom(room, slot, poses, solid, places, point, here) >= near)
        continue;
      if (sparse !== undefined) {
        let entry: Float64Array | undefined = sparse.get(slot);
        if (entry === undefined) {
          entry = new Float64Array(4);
          entry[0] = -Infinity;
          sparse.set(slot, entry);
        }
        entry[1] = here[0]!;
        entry[2] = here[1]!;
        entry[3] = here[2]!;
      } else {
        room.spots.set(here, 3 * slot);
      }
      const wall: ILooseWall = whole.runs ? wallOf(one, whole, point) : whole;
      close.push({
        item: point,
        points: [point],
        solid,
        cord: matter,
        rule: wall.rule,
        kind,
        slot,
      });
    }
  }
  const readings: IWalls["readings"] = readPairs(
    one,
    close,
    places,
    states,
    second,
    near,
    poses,
  );
  for (let index: number = 0; index < close.length; ++index) {
    const slot: number = close[index]!.slot;
    // Only the lower endpoint can justify skipping another measurement.
    const nextGap = readings[index]!.near;
    if (sparse !== undefined) {
      const entry: Float64Array | undefined = sparse.get(slot);
      if (entry !== undefined) entry[0] = nextGap;
    } else {
      room.gaps[slot] = nextGap;
    }
  }
  return { pairs: close, readings };
}

/** What may touch, with its distances. */
interface IWalls {
  readonly pairs: readonly ILoosePair[];
  readonly readings: readonly AutoMoviePhysicsClearanceReading.IReading[];
}
