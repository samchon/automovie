import { AutoMoviePhysicsSurfaceCrossing, AutoMoviePhysicsSurfaceGap } from "@automovie/physics";

import { COLLISION_TOLERANCE } from "./COLLISION_TOLERANCE";
import type { CollisionHitResolution } from "./CollisionHitResolution";
import type { IAssemblyOverlap } from "./IAssemblyOverlap";
import type { IMovedPart } from "./IMovedPart";
import { judgeDrawnRoom } from "./judgeDrawnRoom";
import { readCrossingShape } from "./readCrossingShape";

/**
 * Keep the parts of a rigid assembly for any number of placements, and tell at each which pairs
 * lie deeper in each other than is stated, or may do so.
 *
 * One physics session holds the parts, so a part that stands as it did in the reading before is
 * neither boxed, searched nor posed again. A pair is judged as `judgeDrawnPair` judges it, first
 * by its edges and then by the room that both fill. The session belongs to one check of one
 * assembly, whose triangles do not change meanwhile.
 *
 * @param exempt The pairs that are never compared, `uuid|uuid`, each of two of the parts.
 * @param stated The metres that two parts, by uuid, may lie in each other. `Infinity` leaves the
 *   pair out.
 * @returns Reads one placement: the x, y and z axis and the origin of each part, twelve numbers in
 *   the order of the parts, and whether two carriers have moved against each other. Only the pairs
 *   of such carriers are compared. The overlaps are in the order of the parts.
 */
export function prepareMovedOverlaps(
  parts: readonly IMovedPart[],
  exempt: ReadonlySet<string>,
  stated: (first: string, second: string) => number,
): (
  places: Float64Array,
  parted: (first: number, second: number) => boolean,
) => readonly IAssemblyOverlap[] {
  const numbers: ReadonlyMap<string, number> = new Map(
    parts.map(({ id }, index: number): readonly [string, number] => [id, index]),
  );
  const session: AutoMoviePhysicsSurfaceCrossing.ISession = AutoMoviePhysicsSurfaceCrossing.prepare({
    parts: parts.map(({ topology, carrier }): AutoMoviePhysicsSurfaceCrossing.IPart => ({
      shape: readCrossingShape(topology),
      error: 0,
      group: carrier,
    })),
    exclusions: Array.from(exempt, (pair: string): readonly [number, number] => {
      const [first, second]: readonly string[] = pair.split("|");
      return [numbers.get(first!)!, numbers.get(second!)!];
    }),
    // A fit is read for a near pair alone, since one fit may name many parts.
    gives: [],
    tolerance: COLLISION_TOLERANCE,
  });
  return (places, parted): readonly IAssemblyOverlap[] => {
    const asked: { pair: AutoMoviePhysicsSurfaceCrossing.INearPair; give: number }[] = [];
    const { findings, left }: AutoMoviePhysicsSurfaceCrossing.IRead = session.read({
      places,
      budget: Infinity,
      ask: (pair: AutoMoviePhysicsSurfaceCrossing.INearPair): number | null => {
        const first: IMovedPart = parts[pair.a]!;
        const second: IMovedPart = parts[pair.b]!;
        if (!parted(first.carrier, second.carrier)) return null;
        const give: number = stated(first.id, second.id);
        if (give === Infinity) return null;
        const apart: AutoMoviePhysicsSurfaceGap.IProof | null = AutoMoviePhysicsSurfaceGap.prove({
          a: pair.surfaceA,
          b: pair.surfaceB,
        });
        // A part that lies in the other whole is as far from its surface as it is deep.
        if (apart?.nested === false) return null;
        asked.push({ pair, give });
        return give;
      },
    });
    const overlaps: IAssemblyOverlap[] = [];
    // Both lists of the session keep the order in which the pairs were asked for.
    let found: number = 0;
    let open: number = 0;
    for (const { pair, give } of asked) {
      const { a, b }: AutoMoviePhysicsSurfaceCrossing.INearPair = pair;
      const finding: AutoMoviePhysicsSurfaceCrossing.IFinding | undefined = findings[found];
      const edges: AutoMoviePhysicsSurfaceCrossing.IFinding | undefined =
        finding?.a === a && finding.b === b ? finding : undefined;
      if (edges !== undefined) ++found;
      const undecided: boolean = left[open]?.a === a && left[open]?.b === b;
      if (undecided) ++open;
      const depth: number | null | undefined = undecided
        ? null
        : edges?.permitted === false
          ? edges.depth
          : measureRoom(pair, give);
      if (depth !== undefined)
        overlaps.push({ first: parts[a]!.id, second: parts[b]!.id, depth });
    }
    return overlaps;
  };
}

/**
 * How deep the room is that both parts fill beyond the give, `null` where that is not decided and
 * `undefined` where there is none.
 */
function measureRoom(
  { surfaceA, surfaceB }: AutoMoviePhysicsSurfaceCrossing.INearPair,
  give: number,
): number | null | undefined {
  const room: CollisionHitResolution | null = judgeDrawnRoom(
    { a: { surface: surfaceA }, b: { surface: surfaceB }, give, tolerance: COLLISION_TOLERANCE },
    false,
    { comparisons: null, surfaceTriangles: null },
  );
  if (room === null) return undefined;
  if (!room.success) return null;
  return room.type === "witness" ? -room.separation : undefined;
}
