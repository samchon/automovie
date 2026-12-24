import {
  AutoMovieGeometryConvexHullOperations as Hull,
  AutoMovieGeometryMath as Math3,
} from "@automovie/geometry";
import type { IAutoMovieRigSolid } from "@automovie/interface";

import { FRAME } from "./FRAME";
import type { IFlowSolid } from "./IFlowSolid";
import { latheMesh } from "./latheMesh";
import { measureVolume } from "./measureVolume";
import { prepareEllipsoid } from "./prepareEllipsoid";
import { splitFaces } from "./splitFaces";
import { squareFaces } from "./squareFaces";
import { writeStillFrame } from "./writeStillFrame";

/**
 * Greatest radius, metres, that 24 sides show within 0.5 mm of their depth in a fluid. A
 * greater one takes twice as many, whose error is a quarter.
 */
const ROUND: number = 0.04;

/** Eight corners of a box and its twelve triangles, outward. */
const BOX: readonly number[] = [
  0, 1, 3, 0, 3, 2, 4, 6, 7, 4, 7, 5, 0, 4, 5, 0, 5, 1, 2, 3, 7, 2, 7, 6, 0, 2,
  6, 0, 6, 4, 1, 5, 7, 1, 7, 3,
];

/**
 * Prepare one solid for a fluid: its volume, its faces, its round parts and the ellipsoid
 * that stands for it in slow flow.
 *
 * A ground never moves and nothing streams around it, so it gives `null`.
 *
 * @param link Number of its link.
 */
export function prepareFlowSolid(
  solid: IAutoMovieRigSolid,
  link: number,
): IFlowSolid | null {
  if (solid.kind === "terrain") return null;
  const frame: Float64Array = new Float64Array(FRAME);
  writeStillFrame(solid.transform, frame, 0);
  const place = (x: number, y: number, z: number): [number, number, number] => [
    frame[0] + frame[3] * x + frame[4] * y + frame[5] * z,
    frame[1] + frame[6] * x + frame[7] * y + frame[8] * z,
    frame[2] + frame[9] * x + frame[10] * y + frame[11] * z,
  ];
  const carry = (own: Float64Array): Float64Array => {
    const out: Float64Array = new Float64Array(own.length);
    for (let at: number = 0; at < own.length; at += 3)
      out.set(place(own[at], own[at + 1], own[at + 2]), at);
    return out;
  };
  const axes: Float64Array = frame.slice(3, 12);
  const way: readonly [number, number, number] = [axes[1], axes[4], axes[7]];

  if (solid.kind === "sphere") {
    const { radius } = solid;
    const volume: number = (4 / 3) * Math.PI * radius * radius * radius;
    const middle: readonly [number, number, number] = place(0, 0, 0);
    return {
      link,
      middle,
      axes,
      half: [radius, radius, radius],
      reach: radius,
      volume,
      centre: middle,
      mesh: null,
      faces: new Float64Array(),
      squares: new Float64Array(),
      side: 1 / 2,
      rod: null,
      rounds: [{ place: middle, radius, share: 1 }],
      ellipsoid: prepareEllipsoid([radius, radius, radius], volume),
      doubt: 0.1,
    };
  }
  if (solid.kind === "capsule" || solid.kind === "cylinder") {
    const { radius, halfLength } = solid;
    const [sides, rings] = [24, 4].map(
      (count) => count * Math3.pow(2, Math.max(0, Math.ceil(Math.log2(radius / ROUND) / 2))),
    );
    const ball: boolean = solid.kind === "capsule";
    const outline: (readonly [number, number])[] = ball
      ? Array.from({ length: 2 * rings + 2 }, (_, ring) => {
          const upper: boolean = ring > rings;
          const angle: number = (Math.PI * (ring - rings - (upper ? 1 : 0))) / (2 * rings);
          return [
            ring === 0 || ring === 2 * rings + 1 ? 0 : radius * Math3.cos(angle),
            radius * Math3.sin(angle) + (upper ? halfLength : -halfLength),
          ];
        })
      : [
          [radius, -halfLength],
          [radius, halfLength],
        ];
    const volume: number = Math.PI *
      radius *
      radius *
      (2 * halfLength +
      (ball ? (4 / 3) * radius : 0));
    const plain: Float64Array = latheMesh(outline, sides);
    // The flat sides lie inside the round ones. They move out until the volume is right.
    const wider: number = Math.sqrt(volume / measureVolume(plain)[0]);
    const mesh: Float64Array = carry(
      plain.map((value, at) => (at % 3 === 1 ? value : value * wider)),
    );
    const lids: Float64Array = ball
      ? new Float64Array()
      : plain.slice(0, 9 * sides).map((value, at) => (at % 3 === 1
          ? value
          : value * wider));
    const top: Float64Array = ball
      ? lids
      : plain.slice(-9 * sides).map((value, at) => (at % 3 === 1
          ? value
          : value * wider));
    const middle: readonly [number, number, number] = place(0, 0, 0);
    const half: readonly [number, number, number] = [
      radius,
      halfLength + (ball ? radius : 0),
      radius,
    ];
    const faces: Float64Array = splitFaces(
      carry(Float64Array.from([...lids, ...top])),
      radius,
    );
    return {
      link, middle, axes, half, volume, centre: middle, mesh, side: 1 / 2,
      reach: ball ? wider * (halfLength + radius) : wider * Math.sqrt(radius * radius + halfLength * halfLength),
      faces, squares: squareFaces(faces, axes, half),
      rod: halfLength > 0 ? { way, half: halfLength, radius } : null,
      rounds: ball ? [-1, 1].map((end) => ({ place: place(0, end * halfLength, 0), radius, share: 1 / 2 })) : [],
      ellipsoid: prepareEllipsoid(half, volume),
      // Within a tenth from a Reynolds number of 100 upward, and a fifth too low at 10.
      doubt: 0.2,
    };
  }

  let own: Float64Array;
  if (solid.kind === "mesh")
    own =
      Float64Array.from([...solid.indices].flatMap((point) => [...solid.positions.subarray(3 * point, 3 * point + 3)]));
  else if (solid.kind === "hull")
    own = Float64Array.from(Hull.readPhysicalShapeHull(solid).faces.flatMap((
      { loop },
    ) =>
      loop.slice(2).flatMap((corner, index) => [loop[0], loop[index + 1], corner].flatMap((
        { x, y, z },
      ) => [x, y, z]))));
  else {
    const { x, y, z } = solid.halfExtents;
    own =
      Float64Array.from(BOX.flatMap((corner) => [corner & 4 ? x : -x, corner & 2 ? y : -y, corner & 1 ? z : -z]));
  }
  const closed: boolean = solid.kind !== "mesh" || solid.closed;
  const [low, high] = [Math.min, Math.max].map((pick) =>
    [0, 1, 2].map((axis) =>
      own.reduce(
        (found, value, at) => (at % 3 === axis ? pick(found, value) : found),
        own[axis],
      ),
    ),
  );
  const half: readonly [number, number, number] = [
    (high[0] - low[0]) / 2,
    (high[1] - low[1]) / 2,
    (high[2] - low[2]) / 2,
  ];
  const middle: readonly [number, number, number] = place(
    (high[0] + low[0]) / 2,
    (high[1] + low[1]) / 2,
    (high[2] + low[2]) / 2,
  );
  const triangles: Float64Array = carry(own);
  const [volume, cx, cy, cz] = closed
    ? measureVolume(triangles)
    : [0, ...middle];
  const reach: number = Math.sqrt(half[0] ** 2 + half[1] ** 2 + half[2] ** 2);
  const [least, shorter, longer] = [...half].sort((a, b) => a - b);
  const faces: Float64Array = splitFaces(triangles, reach);
  return {
    link, middle, axes, half, reach, volume, centre: [cx, cy, cz], mesh: closed ? triangles : null,
    faces, squares: squareFaces(faces, axes, half), side: closed ? 1 / 2 : 1, rod: null, rounds: [],
    ellipsoid: prepareEllipsoid(half, volume),
    // The number is that of a plate. How deep a long bar is along the stream changes it as well.
    doubt: longer > 5 * shorter && 10 * least > shorter ? 0.41 : 0.1,
  };
}
