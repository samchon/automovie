import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { FRAME } from "./FRAME";
import type { IFrameReader } from "./IFrameReader";
import type { IShade } from "./IShade";
import { carriersOf } from "./carriersOf";
import { readPoint } from "./readPoint";
import { readSize } from "./readSize";
import { readSolidSphere } from "./readSolidSphere";
import { turnVector } from "./turnVector";

/**
 * List the bodies that lie within their own width behind another one, along the stream that they
 * meet.
 *
 * Each body is taken as a ball around its solids. So it is a hint and no measure of a wake.
 *
 * @param among Places in the list of the bodies that the fluid surrounds.
 * @param seconds When it is read.
 * @param place Write the frames of the links of some bodies at a second.
 */
export function listShades(
  { surface, flow, size }: AutoMoviePhysicsInfluencePreparing.ILaw.IFluid,
  bodies: readonly AutoMoviePhysicsInfluencePreparing.IBody[],
  among: readonly number[],
  seconds: readonly number[],
  readCarrier: IFrameReader,
  place: (second: number, reads: readonly number[]) => readonly Float64Array[],
): readonly IShade[] {
  const balls: readonly (readonly (readonly [link: number, x: number, y: number, z: number, radius: number])[])[] = among.map(
    (body) =>
      bodies[body].links.flatMap(({ solids }, link) =>
        solids.flatMap((solid) => {
          const ball = readSolidSphere(solid);
          return ball ? [[link, ...ball] as const] : [];
        }),
      ),
  );
  const carriers: readonly number[] = carriersOf(surface, bodies);
  const carrier: Float64Array = new Float64Array(FRAME);
  const found: Map<string, IShade> = new Map();
  for (const second of seconds) {
    const frames: readonly Float64Array[] = place(second, [
      ...new Set([...among, ...carriers]),
    ]);
    readCarrier(second, frames, carrier);
    const [sx, sy, sz] = turnVector(carrier, flow, readSize(size, second));
    const extents: readonly (IExtent | null)[] = balls.map(
      (own, index) => (own.length === 0
        ? null
        : readExtent(own, frames[among[index]])),
    );
    for (const [back, one] of extents.entries()) {
      if (!one) continue;
      const stream: readonly [number, number, number] = [
        sx + carrier[12] - one.speed[0],
        sy + carrier[13] - one.speed[1],
        sz + carrier[14] - one.speed[2],
      ];
      const pace: number = Math.sqrt(
        stream[0] ** 2 + stream[1] ** 2 + stream[2] ** 2,
      );
      if (!(pace > 0)) continue;
      for (const [front, other] of extents.entries()) {
        const key: string = `${front}/${back}`;
        if (front === back || !other || found.has(key)) continue;
        const way: readonly number[] = one.centre.map(
          (value, axis) => value - other.centre[axis],
        );
        const along: number = (way[0] * stream[0] +
          way[1] * stream[1] +
          way[2] * stream[2]) /
          pace;
        const aside: number = Math.sqrt(
          Math.max(0, way[0] ** 2 + way[1] ** 2 + way[2] ** 2 - along * along),
        );
        if (
          along > 0 &&
          aside < one.radius + other.radius &&
          along - one.radius - other.radius <= 2 * one.radius
        )
          found.set(key, { second, front: among[front], back: among[back] });
      }
    }
  }
  return [...found.values()];
}

/** A ball around all solids of a body, with the speed of the link of the first one. */
interface IExtent {
  readonly centre: readonly [number, number, number];
  readonly radius: number;
  readonly speed: readonly [number, number, number];
}

function readExtent(
  balls: readonly (readonly [link: number, x: number, y: number, z: number, radius: number])[],
  frames: Float64Array,
): IExtent {
  const places: readonly (readonly [number, number, number])[] = balls.map(
    ([link, x, y, z]) => readPoint(frames, FRAME * link, { x, y, z }),
  );
  const [x, y, z]: readonly number[] = [0, 1, 2].map(
    (axis) => places.reduce((sum, own) => sum + own[axis], 0) / places.length,
  );
  const at: number = FRAME * balls[0][0] + 12;
  return {
    centre: [x, y, z],
    speed: [frames[at], frames[at + 1], frames[at + 2]],
    radius: Math.max(
      ...places.map((own, index) => balls[index][4] + Math.sqrt((own[0] - x) ** 2 + (own[1] - y) ** 2 + (own[2] - z) ** 2)),
    ),
  };
}
