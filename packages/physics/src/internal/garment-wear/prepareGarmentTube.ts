import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import { GARMENT_LANES } from "./GARMENT_LANES";
import type { GarmentPoint } from "./GarmentPoint";
import type { IGarmentTube } from "./IGarmentTube";
import { sliceGarmentWearer } from "./sliceGarmentWearer";

/** Metres between two sections, the source's `step`. */
const STEP: number = 0.018;

const hull2D = AutoMovieGeometryMath.prepareConvexHull2D();

/**
 * Read a part of the body as convex sections along its axis.
 *
 * The posed body is cut by level planes, or by planes square to an arm or the neck,
 * without the arms. Each cut's convex outline is divided at the middle of its depth,
 * so that the front and the back end on the same side line.
 *
 * @param meshes The body first, then the garments worn on it, in the garment's frame.
 * @param from Lowest level the cloth reaches, and `to` the highest.
 * @reference Humanoit 0.2 (MIT), `src/clothing/pattern-fit.js`, `sections` and
 *   `section`. The source gathers the vertices near a plane. Ours cuts the triangles.
 */
export function prepareGarmentTube(props: {
  around: IAutoMovieGarmentDeclaration.Around | "hips";
  meshes: readonly { positions: Float64Array; indices: ArrayLike<number> }[];
  joint: (
    name: "neck" | "head" | `${"left" | "right"}${"UpperArm" | "LowerArm" | "Hand" | "UpperLeg" | "LowerLeg" | "Foot"}`,
  ) => GarmentPoint;
  from: number;
  to: number;
}): IGarmentTube {
  const { around, meshes, joint, from, to } = props;
  const axis: IGarmentTube["axis"] = prepareAxis(around, joint);
  // The arms join the trunk at the shoulder joints.
  const shoulder: number = around === "trunk"
    ? Math.min(joint("leftUpperArm")[0], -joint("rightUpperArm")[0])
    : Infinity;
  const limb: number = around === "leftArm" || around === "leftLeg"
    ? 1
    : around === "rightArm" || around === "rightLeg"
      ? -1
      : 0;
  // Beside the hips only what reaches between both hip joints belongs to them. A hand hangs outside.
  const hip: number = around === "hips"
    ? Math.min(joint("leftUpperLeg")[0], -joint("rightUpperLeg")[0])
    : Infinity;
  // The foot reaches far before a leg that cloth hangs around.
  const ankle: number = around === "leftLeg"
    ? joint("leftFoot")[1]
    : around === "rightLeg"
      ? joint("rightFoot")[1]
      : -Infinity;
  const count: number = Math.max(1, Math.ceil((to - from) / STEP));
  const rows: (IGarmentTube.IRow | null)[] = Array.from(
    { length: count + 1 },
    (_, i) => section(from + (to - from) * i / count),
  );
  if (rows.every((row) => !row))
    throw new Error(`No section of the wearer's ${around} lies at the garment`);
  // A plane that finds no such part takes the shape of the nearest that does.
  return {
    axis,
    rows: rows.map((row, i): IGarmentTube.IRow => {
      for (let k: number = 0; !row; ++k)
        row = rows[i + k] ?? rows[i - k] ?? null;
      return { ...row, level: from + (to - from) * i / count };
    }),
  };

  function section(level: number): IGarmentTube.IRow | null {
    if (level < ankle) return null;
    const { origin, along, side, front } = axis(level);
    const points: { x: number; y: number; z: number }[] = [];
    /** Whether the body's arms leave its trunk above this level. */
    let parted: boolean = false;
    for (const [i, mesh] of meshes.entries()) {
      const outlines = sliceGarmentWearer(mesh, origin, along).map(
        (outline) => ({
          outline,
          flat: Array.from({ length: outline.length / 3 }, (_, k) => {
            const p: GarmentPoint = [
              outline[3 * k]! - origin[0],
              outline[3 * k + 1]! - origin[1],
              outline[3 * k + 2]! - origin[2],
            ];
            return { x: dot(p, side), y: 0, z: dot(p, front) };
          }),
        }),
      );
      const middle = (flat: readonly { x: number }[]): number => flat.reduce((
        sum,
        p,
      ) => sum + p.x, 0) /
        flat.length;
      if (around === "trunk" && i === 0) parted = (["left", "right"] as const).every((
        name,
      ) =>
        level < joint(`${name}Hand`)[1] || outlines.some(({ flat }) => middle(flat) * joint(`${name}UpperArm`)[0] > 0 &&
          Math.abs(middle(flat)) >= shoulder));
      for (const { outline, flat } of outlines) {
        if (around === "trunk") {
          if (Math.abs(middle(flat)) >= shoulder) continue;
          // An outline that reaches past the middle of an arm holds that arm too, as in a sleeve
          // that begins below the armpit.
          const joined: boolean = !parted ||
            flat.some(({ x }) => Math.abs(x) > beside(level));
          points.push(
            ...joined ? flat.filter(({ x }) => Math.abs(x) <= shoulder) : flat,
          );
          continue;
        }
        if (around === "hips") {
          if (least(flat, "x") < hip && least(flat, "x", -1) < hip)
            points.push(...flat);
          continue;
        }
        if (
          !(least(flat, "x") < 0 &&
          least(flat, "x", -1) < 0 &&
          least(flat, "z") < 0 &&
          least(flat, "z", -1) < 0)
        )
          continue;
        // Beside the shoulder and above the fork the plane also cuts the trunk.
        for (let k: number = 0; limb && k < outline.length; k += 3)
          if (
          limb * outline[k]! <=
          0
        )
          return null;
        if (i === 0 || limb) points.push(...flat);
      }
    }
    const hull = hull2D(points);
    if (hull.length < 3) return null;
    const u: number = around === "trunk" || around === "hips"
      ? 0
      : (least(hull, "x") - least(hull, "x", -1)) / 2;
    const v: number = (least(hull, "z") - least(hull, "z", -1)) / 2;
    return {
      level,
      centre: [u, v],
      radii: Float64Array.from({ length: GARMENT_LANES }, (_, k) => {
        const angle: number = 2 * Math.PI * k / GARMENT_LANES;
        const x: number = Math.cos(angle);
        const z: number = Math.sin(angle);
        let radius: number = 0;
        for (const [i, a] of hull.entries()) {
          const b = hull[(i + 1) % hull.length]!;
          // The outline crosses the ray where it changes sides of it.
          const p: number = x * (a.z - v) - z * (a.x - u);
          const q: number = x * (b.z - v) - z * (b.x - u);
          if (p >= 0 === q >= 0) continue;
          const t: number = p / (p - q);
          radius = Math.max(radius, x * (a.x - u + t * (b.x - a.x)) + z * (a.z - v + t * (b.z - a.z)));
        }
        return radius;
      }),
    };
  }
  /** Distance from the body's middle to the nearer arm's line at a level, from the shoulder to the hand. */
  function beside(level: number): number {
    return Math.min(...(["left", "right"] as const).map((side) => {
      const line: GarmentPoint[] = [joint(`${side}UpperArm`), joint(`${side}LowerArm`), joint(`${side}Hand`)];
      const next: number = line.findIndex((p) => p[1] <= level);
      if (next === 0) return Math.abs(line[0]![0]);
      if (next < 0) return Math.abs(line[2]![0]);
      const [p, q] = [line[next - 1]!, line[next]!];
      return Math.abs(p[0] + (level - p[1]) / (q[1] - p[1]) * (q[0] - p[0]));
    }));
  }
}

/** Least of a coordinate, or with `sign` -1 the least of its opposite. */
function least(
  points: readonly { x: number; z: number }[],
  key: "x" | "z",
  sign: number = 1,
): number {
  return points.reduce((low, p) => Math.min(low, sign * p[key]), Infinity);
}

function prepareAxis(
  around: Parameters<typeof prepareGarmentTube>[0]["around"],
  joint: Parameters<typeof prepareGarmentTube>[0]["joint"],
): IGarmentTube["axis"] {
  if (around === "leftLeg" || around === "rightLeg") {
    const leg = around === "leftLeg" ? "left" : "right";
    const line: GarmentPoint[] = [
      joint(`${leg}UpperLeg`),
      joint(`${leg}LowerLeg`),
      joint(`${leg}Foot`),
    ];
    return (level) => {
      const [p, q] = level > line[1]![1]
        ? [line[0]!, line[1]!]
        : [line[1]!, line[2]!];
      const t: number = Math.max(
        0,
        Math.min(1, (level - p[1]) / (q[1] - p[1])),
      );
      return {
        origin: [p[0] + t * (q[0] - p[0]), level, p[2] + t * (q[2] - p[2])],
        along: [0, 1, 0],
        side: [1, 0, 0],
        front: [0, 0, 1],
      };
    };
  }
  if (around === "trunk" || around === "hips" || around === "head") {
    const at: GarmentPoint = around === "head" ? joint("head") : [0, 0, 0];
    return (level) => ({
      origin: [at[0], level, at[2]],
      along: [0, 1, 0],
      side: [1, 0, 0],
      front: [0, 0, 1],
    });
  }
  if (around === "neck") {
    const neck: GarmentPoint = joint("neck");
    const along: GarmentPoint = toward(neck, joint("head"));
    const side: GarmentPoint = square([1, 0, 0], along);
    return (level) => {
      const t: number = (level - neck[1]) / along[1];
      return {
        origin: move(neck, along, t),
        along,
        side,
        front: cross(side, along),
      };
    };
  }
  const name = around === "leftArm" ? "left" : "right";
  const shoulder: GarmentPoint = joint(`${name}UpperArm`);
  const elbow: GarmentPoint = joint(`${name}LowerArm`);
  const upper: GarmentPoint = toward(shoulder, elbow);
  const lower: GarmentPoint = toward(elbow, joint(`${name}Hand`));
  const length: number = Math.hypot(...minus(elbow, shoulder));
  const place = (s: number): GarmentPoint =>
    s < length ? move(shoulder, upper, s) : move(elbow, lower, s - length);
  return (level) => {
    // The bend is spread over the sections beside the elbow.
    const along: GarmentPoint = toward(
      place(level - 2 * STEP),
      place(level + 2 * STEP),
    );
    const side: GarmentPoint = square([0, 1, 0], along);
    const front: GarmentPoint = cross(side, along);
    return {
      origin: place(level),
      along,
      side,
      front: front[2] < 0 ? [-front[0], -front[1], -front[2]] : front,
    };
  };
}

function dot(a: GarmentPoint, b: GarmentPoint): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function minus(a: GarmentPoint, b: GarmentPoint): GarmentPoint {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function move(a: GarmentPoint, along: GarmentPoint, by: number): GarmentPoint {
  return [a[0] + by * along[0], a[1] + by * along[1], a[2] + by * along[2]];
}

function toward(a: GarmentPoint, b: GarmentPoint): GarmentPoint {
  const d: GarmentPoint = minus(b, a);
  const length: number = Math.hypot(...d);
  return [d[0] / length, d[1] / length, d[2] / length];
}

/** The unit part of a direction that is square to an axis. */
function square(a: GarmentPoint, along: GarmentPoint): GarmentPoint {
  return toward([0, 0, 0], move(a, along, -dot(a, along)));
}

function cross(a: GarmentPoint, b: GarmentPoint): GarmentPoint {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}
