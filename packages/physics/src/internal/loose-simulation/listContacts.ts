import { AutoMovieGeometryMath, type AutoMovieGeometrySeparationOperations } from "@automovie/geometry";

import type { AutoMoviePhysicsClearanceReading } from "../../services/AutoMoviePhysicsClearanceReading";
import type { IClippedCorner } from "./IClippedCorner";
import type { ILooseContact } from "./ILooseContact";
import type { ILoosePressed } from "./ILoosePressed";
import type { ILooseSunken } from "./ILooseSunken";
import { clipFace } from "./clipFace";
import { numberPressed } from "./numberPressed";
import { pressFace } from "./pressFace";
import { pressLine } from "./pressLine";

/** Share of its length by which a direction may miss the normal of a face, 0.08 degrees. */
const FACE: number = 1 / 1_048_576;

/** Metres by which a list of points may miss the deepest one, from the error of a distance. */
const NEAR: number = 1 / 1_048_576;

/**
 * List the points at which two convex solids lie on each other.
 *
 * If the direction in which they part soonest is the normal of a face, the face, edge or
 * corner of the other one is cut to what lies over it, and each corner of the rest is a
 * point with its own depth. Else two edges cross, or something round touches, and the
 * nearest point is the only one. The second solid gives the face when both do, so a body
 * that lies flat keeps the same points.
 *
 * A measured layer is pressed by every face of the other solid that looks at it, each over the
 * part that lies in it. So a solid that goes in with a corner presses by the faces around that
 * corner.
 *
 * @param a First solid, or `null` when it has no corners.
 * @param from Its frame.
 * @param b Second solid.
 * @param to Its frame.
 * @param levels Depths at which the pressure of the layers of both changes, or `null` without a
 *   layer.
 * @reference [Jolt Physics](https://github.com/jrouwe/JoltPhysics): clipping one
 *   convex face against an opposing face to form contact points (all corners kept here)
 */
export function listContacts(
  a: AutoMovieGeometrySeparationOperations.ISeparationCore | null,
  from: Float64Array,
  b: AutoMovieGeometrySeparationOperations.ISeparationCore | null,
  to: Float64Array,
  { distance, normal, pointA, pointB }: AutoMoviePhysicsClearanceReading.IReading,
  levels: readonly number[] | null,
): readonly ILooseContact[] {
  const way: readonly [number, number, number] = [normal.x, normal.y, normal.z];
  let singleCache: readonly ILooseContact[] | null = null;
  function getSingle(): readonly ILooseContact[] {
    if (singleCache !== null) return singleCache;
    const nearest: ILooseSunken = {
      normal: way,
      depth: -distance,
      place: [
        AutoMovieGeometryMath.midpoint(pointA.x, pointB.x),
        AutoMovieGeometryMath.midpoint(pointA.y, pointB.y),
        AutoMovieGeometryMath.midpoint(pointA.z, pointB.z),
      ],
    };
    const round: number = a && b
      ? Math.min(a.radius, b.radius) / (1 + Math.min(a.radius, b.radius) / (Math.max(a.radius, b.radius) || 1))
      : ((a ?? b)?.radius ?? 0);
    singleCache = levels
      ? numberPressed(pressLine([{ ...nearest, ends: true }], round))
      : [{ ...nearest, id: -1, area: 0, growth: 0, part: 1, round }];
    return singleCache;
  }
  if (!a || !b) return getSingle();
  const [first, second]: readonly IFaced[] = [
    findFace(a, from, way, 1),
    findFace(b, to, way, -1),
  ];
  const [base, top, side]: readonly [IFaced, IFaced, 1 | -1] = second.even >= 1 - FACE
    ? [second, first, -1]
    : [first, second, 1];
  if (base.even < 1 - FACE) return getSingle();

  const face: readonly (readonly [number, number, number])[] = cornersOf(base).map(
    ({ place }) => place,
  );
  const [nx, ny, nz] = base.normal;
  /** What of a face of the other solid lies over this one. */
  function clip(
    own: IFaced,
  ): readonly (ILooseSunken & Omit<IClippedCorner, "place">)[] {
    const corners = cornersOf(own);
    const edges: number = corners.length;
    const kept: readonly IClippedCorner[] = clipFace(
      corners.map(({ corner, place }, k) => ({
        corner,
        place,
        before: (k + edges - 1) % edges,
        behind: k,
      })),
      face,
      base.normal,
      edges,
    );
    return kept.map(({ place, corner, before, behind }) => {
      const rise: number = nx * (place[0] - face[0][0]) + ny * (place[1] - face[0][1]) + nz * (place[2] - face[0][2]);
      const depth: number = base.core.radius + own.core.radius - rise;
      // Between the surface of the one and that of the other.
      const down: number = own.core.radius - depth / 2;
      return {
        corner, before, behind, depth, normal: [side * nx, side * ny, side * nz],
        place: [place[0] - down * nx, place[1] - down * ny, place[2] - down * nz],
      };
    });
  }

  if (levels) {
    let deepest: number = -Infinity;
    const pressed: ILoosePressed[] = [];
    if (top.core.starts.length < 2) {
      const kept = clip(top);
      deepest = Math.max(deepest, ...kept.map(({ depth }) => depth));
      pressed.push(
        ...pressLine(kept.map((one) => ({ ...one, ends: one.corner >= 0 })), top.core.radius),
      );
    } else {
      // Transform base normal once into top's local frame instead of rotating every face normal.
      const tf: Float64Array = top.frame;
      const lnx: number = tf[3]! * nx + tf[6]! * ny + tf[9]! * nz;
      const lny: number = tf[4]! * nx + tf[7]! * ny + tf[10]! * nz;
      const lnz: number = tf[5]! * nx + tf[8]! * ny + tf[11]! * nz;
      for (
        let number: number = 0;
        number + 1 < top.core.starts.length;
        ++number
      ) {
        if (
          top.core.faces[4 * number]! * lnx +
          top.core.faces[4 * number + 1]! * lny +
          top.core.faces[4 * number + 2]! * lnz >= -FACE
        )
          continue;
        const kept = clip({ ...top, face: number });
        deepest = Math.max(deepest, ...kept.map(({ depth }) => depth));
        pressed.push(...pressFace(kept, levels));
      }
    }
    return deepest >= -distance - NEAR
      ? numberPressed(pressed)
      : numberPressed([...pressed, ...getSingle()]);
  }

  const edges: number = cornersOf(top).length;
  const all: number = edges + face.length;
  const found: readonly ILooseContact[] = clip(top).map(
    ({ corner, before, behind, place, normal: up, depth }) => {
      const code: number = corner >= 0
        ? corner
        : top.core.count + (top.face * (base.core.starts.length - 1) + base.face) * all * all + before * all + behind;
      return {
        id: 2 * code + (side > 0 ? 1 : 0),
        depth,
        normal: up,
        place,
        area: 0,
        growth: 0,
        part: 1,
        round: top.core.radius,
      };
    },
  );
  return found.some(({ depth }) => depth >= -distance - NEAR)
    ? found
    : [...found, ...getSingle()];
}

/** The face of a solid that looks most in a direction. */
interface IFaced {
  readonly core: AutoMovieGeometrySeparationOperations.ISeparationCore;
  readonly frame: Float64Array;

  /** Its number, or 0 for a solid without faces. */
  readonly face: number;

  /** Its outward unit normal in the world. */
  readonly normal: readonly [number, number, number];

  /** Cosine of the angle between both, -1 for a solid without faces. */
  readonly even: number;
}

function findFace(
  core: AutoMovieGeometrySeparationOperations.ISeparationCore,
  frame: Float64Array,
  way: readonly number[],
  sign: number,
): IFaced {
  const { starts, faces } = core;
  let best: number = -1;
  let even: number = -1;
  if (starts.length > 1) {
    // Transform `sign * way` once into the solid's local frame (R^T * way).
    const wx: number = way[0]!;
    const wy: number = way[1]!;
    const wz: number = way[2]!;
    const lx: number = sign * (frame[3]! * wx + frame[6]! * wy + frame[9]! * wz);
    const ly: number = sign * (frame[4]! * wx + frame[7]! * wy + frame[10]! * wz);
    const lz: number = sign * (frame[5]! * wx + frame[8]! * wy + frame[11]! * wz);
    for (let face: number = 0; face + 1 < starts.length; ++face) {
      const own: number =
        faces[4 * face]! * lx +
        faces[4 * face + 1]! * ly +
        faces[4 * face + 2]! * lz;
      if (own > even) {
        best = face;
        even = own;
      }
    }
  }
  return best < 0
    ? { core, frame, face: 0, normal: [0, 0, 0], even }
    : {
        core,
        frame,
        face: best,
        normal: turn(
          frame,
          faces[4 * best],
          faces[4 * best + 1],
          faces[4 * best + 2],
        ),
        even,
      };
}

/** The corners of a face in the world, or all corners of a solid that has no faces. */
function cornersOf(
  { core, frame, face }: Pick<IFaced, "core" | "frame" | "face">,
): readonly { readonly corner: number; readonly place: readonly [number, number, number] }[] {
  const numbers: readonly number[] = core.starts.length > 1
    ? [...core.loops.subarray(core.starts[face], core.starts[face + 1])]
    : Array.from({ length: core.count }, (_, corner) => corner);
  return numbers.map((corner) => {
    const [x, y, z] = turn(
      frame,
      core.vertices[3 * corner],
      core.vertices[3 * corner + 1],
      core.vertices[3 * corner + 2],
    );
    return { corner, place: [frame[0] + x, frame[1] + y, frame[2] + z] };
  });
}

function turn(
  frame: Float64Array,
  x: number,
  y: number,
  z: number,
): readonly [number, number, number] {
  return [
    frame[3] * x + frame[4] * y + frame[5] * z,
    frame[6] * x + frame[7] * y + frame[8] * z,
    frame[9] * x + frame[10] * y + frame[11] * z,
  ];
}
