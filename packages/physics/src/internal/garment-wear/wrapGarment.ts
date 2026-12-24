import type {
  IAutoMovieGarmentCut,
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentTopology,
  IAutoMovieGarmentWearer,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IGarmentObstacle } from "../garment-barrier/IGarmentObstacle";
import type { GarmentPoint } from "./GarmentPoint";
import type { IGarmentWrap } from "./IGarmentWrap";
import { clearGarmentStart } from "./clearGarmentStart";
import { closeGarmentSeams } from "./closeGarmentSeams";
import { lapGarmentFront } from "./lapGarmentFront";
import { layGarmentPatch } from "./layGarmentPatch";
import { measureGarmentEdges } from "./measureGarmentEdges";
import { prepareGarmentDistance } from "./prepareGarmentDistance";
import type { prepareGarmentTube } from "./prepareGarmentTube";
import { raiseGarmentCollar } from "./raiseGarmentCollar";
import { raiseGarmentHood } from "./raiseGarmentHood";
import { rollGarmentLegs } from "./rollGarmentLegs";
import { rollGarmentPieces } from "./rollGarmentPieces";
import { setGarmentSleeve } from "./setGarmentSleeve";
import { untangleGarmentStart } from "./untangleGarmentStart";

/**
 * Wrap the pieces of a garment around the parts of the body they are worn on, so
 * that their seams already meet.
 *
 * The trunk goes around its sections and each sleeve starts at the armhole of that
 * trunk, then all of it is moved off the body. The collar and the hood rise from the finished neckline and the pocket lies on the finished front.
 *
 * Pieces that name no part of the body keep their flat start in `placed`.
 *
 * @param under Garments worn below, the innermost first.
 * @param placed World `XYZ` triples per draw vertex, moved in place.
 * @reference Humanoit 0.2 (MIT), `src/clothing/night/checkShirt.js`, `cut`: the order.
 */
export function wrapGarment(props: {
  topology: IAutoMovieGarmentTopology;
  cut: Pick<IAutoMovieGarmentCut, "placements" | "folds">;
  wearer: IAutoMovieGarmentWearer;
  under: readonly IGarmentObstacle[];
  at: IAutoMovieVector3;
  left: IAutoMovieVector3;
  placed: Float64Array;
  /** Metres that the cloth keeps from itself. */
  thickness: number;
  /** Metres that the middle of the cloth keeps from the skin. */
  clearance: number;
}): void {
  const { topology, cut: { placements, folds }, wearer, under, at, left, placed, thickness, clearance } = props;
  const { flat, panels, indices, particles } = topology;
  const tubes: Set<IAutoMovieGarmentDeclaration.Around> = new Set();
  for (const { around } of Object.values(placements))
    if (around) tubes.add(around);
  if (!tubes.size) return;

  const local = (x: number, y: number, z: number): GarmentPoint => [
    (x - at.x) * left.x + (z - at.z) * left.z,
    y - at.y,
    (z - at.z) * left.x - (x - at.x) * left.z,
  ];
  const meshes = [wearer, ...under].map((mesh) => {
    const positions: Float64Array = new Float64Array(mesh.positions.length);
    for (let i: number = 0; i < positions.length; i += 3)
      positions.set(local(mesh.positions[i]!, mesh.positions[i + 1]!, mesh.positions[i + 2]!), i);
    return { positions, indices: mesh.indices };
  });
  const joint: Parameters<typeof prepareGarmentTube>[0]["joint"] = (name) => {
    const { x, y, z } = wearer.joints[name]!;
    return local(x, y, z);
  };
  const wrap: IGarmentWrap = {
    topology,
    placements,
    folds,
    meshes,
    joint,
    lap: lapGarmentFront(topology, placements),
    points: flat.map(() => null),
    lanes: new Float64Array(flat.length),
    levels: new Float64Array(flat.length),
  };
  for (const around of ["trunk", "leftArm", "rightArm"] as const) {
    if (!tubes.has(around)) continue;
    const tube = rollGarmentPieces(
      wrap,
      around,
      (panel) => !placements[panel]!.layer,
    );
    if (around !== "trunk") setGarmentSleeve(wrap, around, tube);
  }
  if (tubes.has("leftLeg") || tubes.has("rightLeg")) rollGarmentLegs(wrap);
  const cloth: number[] = indices.map((i) => particles[i]!);
  const surfaces = meshes.map((mesh, i) => prepareGarmentDistance(mesh, i > 0));
  sew();
  if (tubes.has("neck")) raiseGarmentCollar(wrap);
  // A layer whose own pieces are sewn together, such as a belt, goes round the trunk as it does.
  const outer = (panel: string): boolean => placements[panel]!.around === "trunk" &&
    !!placements[panel]!.layer;
  const belts: Set<string> = new Set(
    topology.seams.flatMap(({ a, b }) => {
      const pair: string[] = [panels[a[0]!]!, panels[b[0]!]!];
      return pair.every(outer) ? pair : [];
    }),
  );
  if (belts.size) {
    const worn: number[] = [];
    for (let f: number = 0; f < indices.length; f += 3)
      if (
        indices.slice(f, f + 3).every((i) => placements[panels[i]!]!.around === "trunk" && !outer(panels[i]!))
      )
        worn.push(...indices.slice(f, f + 3));
    rollGarmentPieces(wrap, "trunk", (panel) => belts.has(panel), [
      ...meshes,
      {
        positions: Float64Array.from(wrap.points.flatMap((p) => p ?? [0, 0, 0])),
        indices: worn,
      },
    ]);
  }
  layGarmentPatch(wrap);
  if (tubes.has("head") || tubes.has("nape")) raiseGarmentHood(wrap);
  sew(true);

  /**
   * Join the seams that have both sides, and move the joined cloth off the body.
   *
   * @param whole Whether every piece is placed, so that the cloth also leaves itself.
   */
  function sew(whole: boolean = false): void {
    const own: Float64Array = new Float64Array(placed.length);
    for (const [i, p] of wrap.points.entries()) if (p) own.set(p, 3 * i);
    // Pieces that have no place yet share one particle past the last, so that they move no other.
    const joined: Float64Array = closeGarmentSeams(
      {
        seams: topology.seams.filter(
          ({ a, b }) => wrap.points[a[0]!] && wrap.points[b[0]!],
        ),
        particles: particles.map((particle, i) =>
          wrap.points[i] ? particle : topology.masses.length,
        ),
        masses: [...topology.masses, 0],
      },
      own,
    );
    const points: (GarmentPoint | null)[] = topology.masses.map(() => null);
    for (const [i, p] of wrap.points.entries()) {
      const k: number = 3 * particles[i]!;
      if (p) points[k / 3] = [joined[k]!, joined[k + 1]!, joined[k + 2]!];
    }
    clearGarmentStart(points, cloth, surfaces, GAP);
    if (whole && points.every((p) => p)) {
      const pose: Float64Array = Float64Array.from(points.flatMap((p) => p!));
      const read = (i: number): GarmentPoint => [
        pose[3 * i]!,
        pose[3 * i + 1]!,
        pose[3 * i + 2]!,
      ];
      untangleGarmentStart({
        points: pose,
        faces: cloth,
        rest: measureGarmentEdges(topology),
        thickness,
        obstacles: meshes.map((mesh, i) => ({
          ...mesh,
          clearance: i ? under[i - 1]!.clearance : clearance,
        })),
        clear: (moved): void => {
          for (const i of moved) points[i] = read(i);
          clearGarmentStart(points, cloth, surfaces, GAP, moved);
          for (const [i, p] of points.entries()) pose.set(p!, 3 * i);
        },
      });
    }
    for (const [i, p] of wrap.points.entries()) {
      if (!p) continue;
      const [x, y, z] = points[particles[i]!]!;
      wrap.points[i] = [x, y, z];
      placed[3 * i] = at.x + x * left.x - z * left.z;
      placed[3 * i + 1] = at.y + y;
      placed[3 * i + 2] = at.z + x * left.z + z * left.x;
    }
  }
}

/** Metres between the body and a cloth that starts on it, the `gap` that `checkShirt.js` settles at. */
const GAP: number = 0.006;
