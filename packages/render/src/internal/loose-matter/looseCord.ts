import { AutoMovieGeometryMath } from "@automovie/geometry";
import * as THREE from "three";

import { countCordSides } from "../soft-surface/countCordSides";
import { measureCordError } from "../soft-surface/measureCordError";
import type { ILooseCordFlat } from "./ILooseCordFlat";
import type { ILooseSurface } from "./ILooseSurface";
import { cordChains } from "./cordChains";

/**
 * Draw a cord as a round tube, or an elliptical strap when `flat` is stated, with an end on
 * both sides, cut off square or half an ellipsoid, from point to point.
 *
 * The first side of a round tube is carried along the cord without a turn of its own. A flat
 * cord turns each piece by `flat.outOf`, carries the rest twist along the chain as the cord
 * moves, and scales each ring to `flat.halfThickness` along that direction and `flat.halfWidth`
 * across it. A closed cord spreads over its length what is left between the last ring and the
 * first. Its texture runs along it in the scale of the circumference. Between two points of
 * different radius a round tube is a cone, and its normals lean with it.
 *
 * @param cells Two point numbers for each piece.
 * @param radiusOf The radius at a point, metres.
 * @param places Places of the points without strain, for the length of the texture and the rest
 *   frame of a flat cord.
 * @param ends How open ends are closed: cut flat or rounded.
 * @param flat Flat cross section and piece orientations for a strap, belt or ribbon.
 */
export function looseCord(
  cells: ArrayLike<number>,
  radiusOf: (point: number) => number,
  places: ArrayLike<number>,
  ends: "flat" | "round" = "flat",
  flat?: ILooseCordFlat,
): ILooseSurface {
  const chains: ReturnType<typeof cordChains> = cordChains(cells);
  const points: number[] = [];
  const triangles: number[] = [];
  const coordinates: number[] = [];
  const starts: number[] = [];
  const rows: readonly (readonly IRow[])[] = chains.map(
    ({ points: chain, closed }): readonly IRow[] => {
      const dome: readonly number[] = closed || ends === "flat"
        ? []
        : Array.from(
            { length: AROUND / 4 },
            (_, step): number => (Math.PI / 2) * (1 - (4 * step) / AROUND),
          );
      return [
        ...dome.map((angle): IRow => makeRow(0, -angle)),
        ...chain.map((_, i): IRow => makeRow(i, 0)),
        ...dome.map((angle): IRow => makeRow(chain.length - 1, angle)).reverse(),
      ];
    },
  );
  const restFrames: readonly (IRestFrame | null)[] = chains.map(
    ({ points: chain, closed }): IRestFrame | null =>
      flat === undefined ? null : readRestFrame(chain, closed, places, flat),
  );
  const flatCircumference: number = flat === undefined
    ? 0
    : ellipsePerimeter(flat.halfThickness, flat.halfWidth);
  for (const [number, { points: chain, closed }] of chains.entries()) {
    const start: number = points.length;
    starts.push(start);
    let way: number = 0;
    for (const [row, { i, angle }] of rows[number]!.entries()) {
      const point: number = chain[i]!;
      if (i && angle === 0) {
        const before: number = chain[i - 1]!;
        const circumference: number = flat === undefined
          ? Math.PI * (radiusOf(before) + radiusOf(point))
          : flatCircumference;
        way +=
          AutoMovieGeometryMath.hypot(
            places[3 * point]! - places[3 * before]!,
            places[3 * point + 1]! - places[3 * before + 1]!,
            places[3 * point + 2]! - places[3 * before + 2]!,
          ) / circumference;
      }
      // The ring closes with a second vertex at its first place, where the texture ends.
      for (let side: number = 0; side <= AROUND; ++side) {
        points.push(point);
        coordinates.push(side / AROUND, way + angle / (2 * Math.PI));
        if (row === rows[number]!.length - 1 || side === AROUND) continue;
        const at: number = start + row * (AROUND + 1) + side;
        triangles.push(
          at,
          at + 1,
          at + AROUND + 1,
          at + 1,
          at + AROUND + 2,
          at + AROUND + 1,
        );
      }
    }
    if (closed || ends === "round") continue;
    for (const end of [0, 1]) {
      const cap: number = points.length;
      for (let side: number = 0; side < AROUND; ++side) {
        points.push(chain.at(-end)!);
        coordinates.push(
          0.5 + RING.cosines[side]! / 2,
          0.5 + RING.sines[side]! / 2,
        );
        if (side > 1)
          triangles.push(cap, ...(end ? [cap + side - 1, cap + side] : [cap + side, cap + side - 1]));
      }
    }
  }
  return {
    points: Uint32Array.from(points),
    sides: new Uint8Array(points.length),
    triangles,
    coordinates: Float32Array.from(coordinates),
    place: (now, positions, normals): void => {
      for (const [number, { points: chain, closed }] of chains.entries()) {
        const at: readonly THREE.Vector3[] = chain.map((point): THREE.Vector3 => new THREE.Vector3().fromArray(now, 3 * point));
        const radii: readonly number[] = chain.map(radiusOf);
        const tangents: readonly THREE.Vector3[] = chainTangents(at, closed);
        /** Growth of the radius for each metre along the cord. */
        const slopes: readonly number[] = flat !== undefined
          ? at.map((): number => 0)
          : at.map((_, i): number => {
            const [before, after]: readonly [number, number] = beside(i, at.length, closed);
            const length: number = at[after]!.distanceTo(at[before]!);
            return length > 0 ? (radii[after]! - radii[before]!) / length : 0;
          });
        const restFrame: IRestFrame | null = restFrames[number]!;
        const sides: THREE.Vector3[] = restFrame === null
          ? parallelSides(tangents)
          : flatSides(tangents, restFrame);
        const first: THREE.Vector3 = sides[0]!;
        const last: THREE.Vector3 = sides.at(-1)!;
        const turn: number = closed
          ? AutoMovieGeometryMath.atan2(
              tangents[0]!.x * (last.y * first.z - last.z * first.y) +
                tangents[0]!.y * (last.z * first.x - last.x * first.z) +
                tangents[0]!.z * (last.x * first.y - last.y * first.x),
              last.dot(first),
            )
          : 0;
        let vertex: number = starts[number]!;
        const bnX: Float64Array = new Float64Array(sides.length);
        const bnY: Float64Array = new Float64Array(sides.length);
        const bnZ: Float64Array = new Float64Array(sides.length);
        for (let k: number = 0; k < sides.length; ++k) {
          const t: THREE.Vector3 = tangents[k]!;
          const s: THREE.Vector3 = sides[k]!;
          bnX[k] = t.y * s.z - t.z * s.y;
          bnY[k] = t.z * s.x - t.x * s.z;
          bnZ[k] = t.x * s.y - t.y * s.x;
        }
        const ringCos: Float64Array = RING.cosines;
        const ringSin: Float64Array = RING.sines;
        for (const { i, angle, cosA, sinA } of rows[number]!) {
          // The last ring of a closed cord is the first one, without the rounding of the turn.
          const from: number = closed && i === at.length - 1 ? 0 : i;
          // An open cord spreads no turn, so all of its rings stand alike.
          const ringTurn: number = closed ? (turn * from) / (at.length - 1) : 0;
          const cosTurn: number = ringTurn === 0 ? 1 : AutoMovieGeometryMath.cos(ringTurn);
          const sinTurn: number = ringTurn === 0 ? 0 : AutoMovieGeometryMath.sin(ringTurn);
          const a: number = flat !== undefined ? flat.halfThickness : radii[from]!;
          const b: number = flat !== undefined ? flat.halfWidth : radii[from]!;
          const c: number = Math.min(a, b);
          const p: THREE.Vector3 = at[from]!;
          const px: number = p.x;
          const py: number = p.y;
          const pz: number = p.z;
          const s: THREE.Vector3 = sides[from]!;
          const sx: number = s.x;
          const sy: number = s.y;
          const sz: number = s.z;
          const bx: number = bnX[from]!;
          const by: number = bnY[from]!;
          const bz: number = bnZ[from]!;
          const t: THREE.Vector3 = tangents[from]!;
          const tx: number = t.x;
          const ty: number = t.y;
          const tz: number = t.z;
          const slope: number = slopes[from]!;
          for (let side: number = 0; side <= AROUND; ++side) {
            const baseCos: number = ringCos[side]!;
            const baseSin: number = ringSin[side]!;
            const cosT: number = baseCos * cosTurn - baseSin * sinTurn;
            const sinT: number = baseSin * cosTurn + baseCos * sinTurn;
            const out: number = 3 * vertex++;
            if (angle !== 0) {
              const ka: number = a * cosA * cosT;
              const kb: number = b * cosA * sinT;
              const kc: number = c * sinA;
              positions[out] = px + sx * ka + bx * kb + tx * kc;
              positions[out + 1] = py + sy * ka + by * kb + ty * kc;
              positions[out + 2] = pz + sz * ka + bz * kb + tz * kc;
              const na: number = (cosA * cosT) / a;
              const nb: number = (cosA * sinT) / b;
              const nc: number = sinA / c;
              const nx: number = sx * na + bx * nb + tx * nc;
              const ny: number = sy * na + by * nb + ty * nc;
              const nz: number = sz * na + bz * nb + tz * nc;
              const inv: number =
                1 / (AutoMovieGeometryMath.hypot(nx, ny, nz) || 1);
              normals[out] = nx * inv;
              normals[out + 1] = ny * inv;
              normals[out + 2] = nz * inv;
            } else {
              const ka: number = a * cosT;
              const kb: number = b * sinT;
              positions[out] = px + sx * ka + bx * kb;
              positions[out + 1] = py + sy * ka + by * kb;
              positions[out + 2] = pz + sz * ka + bz * kb;
              let nx: number;
              let ny: number;
              let nz: number;
              if (flat !== undefined) {
                const na: number = cosT / a;
                const nb: number = sinT / b;
                nx = sx * na + bx * nb;
                ny = sy * na + by * nb;
                nz = sz * na + bz * nb;
              } else {
                nx = sx * cosT + bx * sinT - tx * slope;
                ny = sy * cosT + by * sinT - ty * slope;
                nz = sz * cosT + bz * sinT - tz * slope;
              }
              const inv: number =
                1 / (AutoMovieGeometryMath.hypot(nx, ny, nz) || 1);
              normals[out] = nx * inv;
              normals[out + 1] = ny * inv;
              normals[out + 2] = nz * inv;
            }
          }
        }
        if (closed || ends === "round") continue;
        for (const end of [0, at.length - 1]) {
          const sign: number = end ? 1 : -1;
          const t: THREE.Vector3 = tangents[end]!;
          const nx: number = t.x * sign;
          const ny: number = t.y * sign;
          const nz: number = t.z * sign;
          const a: number = flat !== undefined ? flat.halfThickness : radii[end]!;
          const b: number = flat !== undefined ? flat.halfWidth : radii[end]!;
          const p: THREE.Vector3 = at[end]!;
          const px: number = p.x;
          const py: number = p.y;
          const pz: number = p.z;
          const s: THREE.Vector3 = sides[end]!;
          const sx: number = s.x;
          const sy: number = s.y;
          const sz: number = s.z;
          const bx: number = bnX[end]!;
          const by: number = bnY[end]!;
          const bz: number = bnZ[end]!;
          for (let side: number = 0; side < AROUND; ++side) {
            const ka: number = a * ringCos[side]!;
            const kb: number = b * ringSin[side]!;
            const out: number = 3 * vertex++;
            positions[out] = px + sx * ka + bx * kb;
            positions[out + 1] = py + sy * ka + by * kb;
            positions[out + 2] = pz + sz * ka + bz * kb;
            normals[out] = nx;
            normals[out + 1] = ny;
            normals[out + 2] = nz;
          }
        }
      }
    },
  };
}

/** A ring of vertices of the tube. */
interface IRow {
  /** Number of its point in the chain. */
  readonly i: number;

  /**
   * Angle over the half ellipsoid of an end, from its rim, radians: up to a quarter turn at
   * the last point and down to minus one at the first. 0 on the tube itself.
   */
  readonly angle: number;
  readonly cosA: number;
  readonly sinA: number;
}

function makeRow(i: number, angle: number): IRow {
  return {
    i,
    angle,
    cosA: angle === 0 ? 1 : AutoMovieGeometryMath.cos(angle),
    sinA: angle === 0 ? 0 : AutoMovieGeometryMath.sin(angle),
  };
}

/** Rest orientation and piece-to-piece twist of a flat cord chain. */
interface IRestFrame {
  /** Tangent at the first point at rest. */
  readonly firstTangent: THREE.Vector3;

  /** Direction out of the flat face at the first point at rest. */
  readonly firstOut: THREE.Vector3;

  /** Signed twist angle around the tangent from point `i - 1` to point `i` at rest, radians. */
  readonly twists: readonly number[];
}

/** Sides of the tube, by the rule of every cord that is drawn without a view. */
const AROUND: number = countCordSides(1, measureCordError([], 1, undefined));

/** Where the corners of a ring stand about the cord, the first one again at the end. */
interface IRing {
  readonly cosines: Float64Array;
  readonly sines: Float64Array;
}

/** The corners of a ring that is turned about the cord, radians. */
function turnRing(turn: number): IRing {
  const angles: Float64Array = Float64Array.from(
    { length: AROUND + 1 },
    (_: unknown, side: number): number => (2 * Math.PI * side) / AROUND + turn,
  );
  return {
    cosines: angles.map((angle): number => AutoMovieGeometryMath.cos(angle)),
    sines: angles.map((angle): number => AutoMovieGeometryMath.sin(angle)),
  };
}

const RING: IRing = turnRing(0);

/** The points before and after one, by their places in the chain. */
function beside(
  i: number,
  length: number,
  closed: boolean,
): readonly [before: number, after: number] {
  const last: number = length - 1;
  return [
    i > 0 ? i - 1 : closed ? last - 1 : i,
    i < last ? i + 1 : closed ? 1 : i,
  ];
}

/** Unit tangents along a chain by central differences. */
function chainTangents(
  at: readonly THREE.Vector3[],
  closed: boolean,
): readonly THREE.Vector3[] {
  return at.map((_, i): THREE.Vector3 => {
    const [before, after]: readonly [number, number] = beside(
      i,
      at.length,
      closed,
    );
    const tangent: THREE.Vector3 = at[after]!.clone().sub(at[before]!);
    return tangent.lengthSq() > 0
      ? tangent.normalize()
      : new THREE.Vector3(0, 1, 0);
  });
}

/** Parallel-transport an arbitrary starting side along a round cord. */
function parallelSides(tangents: readonly THREE.Vector3[]): THREE.Vector3[] {
  const first: THREE.Vector3 = squareTo(tangents[0]!);
  const sides: THREE.Vector3[] = [first];
  for (const tangent of tangents.slice(1)) {
    const side: THREE.Vector3 = sides.at(-1)!.clone();
    side.addScaledVector(tangent, -side.dot(tangent));
    sides.push(side.lengthSq() > 0 ? side.normalize() : squareTo(tangent));
  }
  return sides;
}

/** Carry a flat cord's rest orientation and twist onto its current tangents. */
function flatSides(
  tangents: readonly THREE.Vector3[],
  { firstTangent, firstOut, twists }: IRestFrame,
): THREE.Vector3[] {
  const sides: THREE.Vector3[] = [
    transport(firstOut, firstTangent, tangents[0]!),
  ];
  for (let i: number = 1; i < tangents.length; ++i) {
    const side: THREE.Vector3 = transport(
      sides[i - 1]!,
      tangents[i - 1]!,
      tangents[i]!,
    );
    const twist: number = twists[i]!;
    if (twist !== 0) side.applyAxisAngle(tangents[i]!, twist);
    side.addScaledVector(tangents[i]!, -side.dot(tangents[i]!));
    sides.push(side.lengthSq() > 0 ? side.normalize() : squareTo(tangents[i]!));
  }
  return sides;
}

/** Precompute the rest flat-out frame and point-to-point twists of one chain. */
function readRestFrame(
  chain: readonly number[],
  closed: boolean,
  places: ArrayLike<number>,
  flat: ILooseCordFlat,
): IRestFrame {
  const at: readonly THREE.Vector3[] = chain.map((point): THREE.Vector3 =>
    new THREE.Vector3().fromArray(places, 3 * point),
  );
  const tangents: readonly THREE.Vector3[] = chainTangents(at, closed);
  const pieceTangents: THREE.Vector3[] = [];
  const pieceOuts: THREE.Vector3[] = [];
  for (let k: number = 0; k < chain.length - 1; ++k) {
    const delta: THREE.Vector3 = at[k + 1]!.clone().sub(at[k]!);
    const pt: THREE.Vector3 = delta.lengthSq() > 0
      ? delta.normalize()
      : tangents[k]!.clone();
    pieceTangents.push(pt);
    const raw: THREE.Vector3 = flat.outOf(chain[k]!, chain[k + 1]!).clone();
    raw.addScaledVector(pt, -raw.dot(pt));
    const out: THREE.Vector3 = raw.lengthSq() > 1e-12
      ? raw.normalize()
      : k > 0
        ? transport(pieceOuts[k - 1]!, pieceTangents[k - 1]!, pt)
        : squareTo(pt);
    // Align the sign with the previous piece so opposite sides of a flat band stay continuous.
    if (k > 0) {
      const expected: THREE.Vector3 = transport(
        pieceOuts[k - 1]!,
        pieceTangents[k - 1]!,
        pt,
      );
      if (expected.dot(out) < 0) out.negate();
    }
    pieceOuts.push(out);
  }
  const pointOuts: THREE.Vector3[] = [];
  const lastPiece: number = pieceOuts.length - 1;
  for (let i: number = 0; i < chain.length; ++i) {
    const tangent: THREE.Vector3 = tangents[i]!;
    const sum: THREE.Vector3 = new THREE.Vector3();
    if (i === 0 || (closed && i === chain.length - 1)) {
      sum.add(pieceOuts[0]!);
      if (closed && lastPiece > 0) {
        const wrapped: THREE.Vector3 = transport(
          pieceOuts[lastPiece]!,
          pieceTangents[lastPiece]!,
          pieceTangents[0]!,
        );
        sum.add(wrapped.dot(pieceOuts[0]!) < 0 ? wrapped.negate() : wrapped);
      }
    } else if (i === chain.length - 1) {
      sum.add(pieceOuts[lastPiece]!);
    } else {
      sum.add(pieceOuts[i - 1]!).add(pieceOuts[i]!);
    }
    sum.addScaledVector(tangent, -sum.dot(tangent));
    pointOuts.push(
      sum.lengthSq() > 1e-12
        ? sum.normalize()
        : i > 0
          ? transport(pointOuts[i - 1]!, tangents[i - 1]!, tangent)
          : squareTo(tangent),
    );
  }
  const twists: number[] = [0];
  for (let i: number = 1; i < chain.length; ++i) {
    const carried: THREE.Vector3 = transport(
      pointOuts[i - 1]!,
      tangents[i - 1]!,
      tangents[i]!,
    );
    const target: THREE.Vector3 = pointOuts[i]!;
    twists.push(
      AutoMovieGeometryMath.atan2(
        tangents[i]!.dot(carried.clone().cross(target)),
        carried.dot(target),
      ),
    );
  }
  return {
    firstTangent: tangents[0]!,
    firstOut: pointOuts[0]!,
    twists,
  };
}

/** Parallel-transport a unit vector from one unit tangent plane to another by minimal rotation. */
function transport(
  vector: THREE.Vector3,
  fromTangent: THREE.Vector3,
  toTangent: THREE.Vector3,
): THREE.Vector3 {
  const dot: number = fromTangent.dot(toTangent);
  const moved: THREE.Vector3 = vector.clone();
  if (dot < 1 - 1e-12 && dot > -1 + 1e-12) {
    const rotation: THREE.Quaternion = new THREE.Quaternion().setFromUnitVectors(
      fromTangent,
      toTangent,
    );
    moved.applyQuaternion(rotation);
  }
  moved.addScaledVector(toTangent, -moved.dot(toTangent));
  return moved.lengthSq() > 1e-12 ? moved.normalize() : squareTo(toTangent);
}

/**
 * Ramanujan's second-order perimeter of an ellipse with semi-axes `a` and `b`, exact for a
 * circle (`a === b`).
 */
function ellipsePerimeter(a: number, b: number): number {
  return Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b)));
}

/** Some unit vector square to a direction, x for a direction without a length. */
function squareTo({ x, y, z }: THREE.Vector3): THREE.Vector3 {
  const square: THREE.Vector3 = Math.abs(x) <= Math.abs(z)
    ? new THREE.Vector3(0, z, -y)
    : new THREE.Vector3(-z, 0, x);
  if (square.lengthSq() === 0) square.set(1, 0, 0);
  return square.normalize();
}
