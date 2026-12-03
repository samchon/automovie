import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanKickboxingRing,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanRefusal,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * The ring a placed prop is.
 * Parameter prop: The ring's prop.
 * Returns: Its centre on the canvas, its size between the ropes and its
 * heading.
 * When the prop declares no canvas, a top rope or a
 * corner post, its ropes stand no square apart, or a post stands off its
 * corner.
 */
function readRing(
  prop: Pick<IAutoMovieMotionHumanProp, OfProp>,
): IAutoMovieMotionHumanKickboxingRing.IRing {
  const affordances: readonly IAutoMovieAffordance[] = prop.affordances ?? [];
  function refuse(reason: string): IAutoMovieMotionHumanRefusal {
    return new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "ring",
      value: prop.subject,
      feasible: {
        kind: "alternatives",
        values: affordances.map((a: IAutoMovieAffordance): string => a.id),
      },
      reason,
      fix: "name a ring whose canvas, top ropes and corner posts its contacts declare, as AutoMovieArchetypeRing.create does",
    });
  }
  function at(id: string): IAutoMovieVector3 {
    const found: IAutoMovieAffordance | undefined = affordances.find(
      (a: IAutoMovieAffordance): boolean => a.id === id,
    );
    if (found === undefined) throw refuse(`${prop.subject} declares no ${id}`);
    return AutoMovieEngineVector3.add(
      prop.frame.position,
      AutoMovieEngineQuaternion.rotateVector(
        prop.frame.rotation,
        found.frame.translation,
      ),
    );
  }
  const canvas: IAutoMovieVector3 = at("canvas");
  function across(a: string, b: string): number {
    const d: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(at(a), at(b));
    return Math.hypot(d.x, d.z);
  }
  const size: number = across("northRope", "southRope");
  if (Math.abs(across("eastRope", "westRope") - size) > 1e-3)
    throw refuse(
      `${prop.subject}'s ropes stand ${size.toFixed(3)} m apart one way and ${across("eastRope", "westRope").toFixed(3)} m the other, no square`,
    );
  const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    prop.frame.rotation,
    { x: 0, y: 0, z: 1 },
  );
  const ring: IAutoMovieMotionHumanKickboxingRing.IRing = {
    centre: canvas,
    size,
    yaw: (Math.atan2(forward.x, forward.z) * 180) / Math.PI,
  };
  const cornerOf: ReturnType<typeof KickboxingRing.prepareCorner> =
    KickboxingRing.prepareCorner(ring);
  for (const [name, id] of Object.entries(KickboxingRing.POSTS) as [
    IAutoMovieMotionHumanKickboxingRing.Corner,
    string,
  ][]) {
    const post: IAutoMovieVector3 = at(id);
    const foot: IAutoMovieVector3 = cornerOf(name);
    if (Math.hypot(post.x - foot.x, post.z - foot.z) > 1e-3)
      throw refuse(
        `${prop.subject}'s ${id} stands off the ${name} corner its ropes put it at`,
      );
  }
  return ring;
}

/*
 * A bounded fighting area: a square ring on the floor, centred on a point and
 * turned by a heading, inside its ropes. Footwork and staging read it to keep
 * the fighters' stances inside the ropes and to find its corners.
 *
 * The ring is a square of `size` metres between the ropes (GLORY rings are 6.1
 * to 7.3 m inside the ropes; the size is the production's). Corners are named
 * in the ring's own frame: the red and blue corners on one diagonal, the two
 * neutral corners on the other. A ring placed in the scene is read from its own
 * contacts (`of`, `AutoMovieArchetypeRing.create`'s): its centre and floor from the `canvas`, its
 * size from the top ropes on opposite sides, its heading from the placement,
 * and its corners named on its posts' tops, `corner1` (`+X +Z`) blue, `corner3`
 * red, `corner4` and `corner2` the neutral corners.
 */
export namespace KickboxingRing {
  /* The ring a placed prop is (`readRing`). */
  export const of: typeof readRing = readRing;

  /*
   * The posts' tops by corner (`AutoMovieArchetypeRing.create`'s `corner1` to `corner4`, counted
   * round from `+X +Z`).
   */
  export const POSTS: Readonly<
    Record<IAutoMovieMotionHumanKickboxingRing.Corner, string>
  > = {
    blue: "corner1",
    neutralB: "corner2",
    red: "corner3",
    neutralA: "corner4",
  };

  /*
   * Prepare a corner's floor point, a margin inside the ropes along both sides.
   * Parameter ring: The ring.
   * Parameter margin: How far inside the ropes, metres.
   * Returns: The reader of a corner, world metres.
   */
  export function prepareCorner(
    ring: IAutoMovieMotionHumanKickboxingRing.IRing,
    margin: number = 0,
  ): (corner: IAutoMovieMotionHumanKickboxingRing.Corner) => IAutoMovieVector3 {
    const h: number = ring.size / 2 - margin;
    const local: Record<
      IAutoMovieMotionHumanKickboxingRing.Corner,
      [number, number]
    > = {
      red: [-h, -h],
      blue: [h, h],
      neutralA: [h, -h],
      neutralB: [-h, h],
    };
    const world: (x: number, z: number) => IAutoMovieVector3 =
      prepareWorld(ring);
    return (
      corner: IAutoMovieMotionHumanKickboxingRing.Corner,
    ): IAutoMovieVector3 => {
      const [x, z] = local[corner];
      return world(x, z);
    };
  }

  /*
   * Prepare whether a floor point lies at least a margin inside the ropes.
   * Parameter ring: The ring.
   * Parameter margin: The margin, metres.
   * Returns: The reader of a point, world metres: true inside.
   */
  export function prepareInside(
    ring: IAutoMovieMotionHumanKickboxingRing.IRing,
    margin: number = 0,
  ): (point: IAutoMovieVector3) => boolean {
    const toLocal: (p: IAutoMovieVector3) => [number, number] =
      prepareLocal(ring);
    const h: number = ring.size / 2 - margin;
    return (point: IAutoMovieVector3): boolean => {
      const [x, z] = toLocal(point);
      return Math.abs(x) <= h + 1e-12 && Math.abs(z) <= h + 1e-12;
    };
  }

  /*
   * Prepare the nearest floor point at least a margin inside the ropes.
   * Parameter ring: The ring.
   * Parameter margin: The margin, metres; below half the size.
   * Returns: The reader of a point, world metres: world metres, at floor
   * height.
   * When the margin is half the size or more.
   */
  export function prepareClamp(
    ring: IAutoMovieMotionHumanKickboxingRing.IRing,
    margin: number = 0,
  ): (point: IAutoMovieVector3) => IAutoMovieVector3 {
    const h: number = ring.size / 2 - margin;
    if (h < 0) throw new Error("A ring margin is less than half its size");
    const toLocal: (p: IAutoMovieVector3) => [number, number] =
      prepareLocal(ring);
    const toWorld: (x: number, z: number) => IAutoMovieVector3 =
      prepareWorld(ring);
    return (point: IAutoMovieVector3): IAutoMovieVector3 => {
      const [x, z] = toLocal(point);
      return toWorld(
        Math.max(-h, Math.min(h, x)),
        Math.max(-h, Math.min(h, z)),
      );
    };
  }

  /*
   * Prepare the reader of a ring-local point in world metres.
   */
  function prepareWorld(
    ring: IAutoMovieMotionHumanKickboxingRing.IRing,
  ): (x: number, z: number) => IAutoMovieVector3 {
    const r: number = (ring.yaw * Math.PI) / 180;
    const c: number = Math.cos(r);
    const s: number = Math.sin(r);
    return (x: number, z: number): IAutoMovieVector3 => ({
      x: ring.centre.x + x * c + z * s,
      y: ring.centre.y,
      z: ring.centre.z - x * s + z * c,
    });
  }

  /*
   * Prepare the reader of a world point in ring-local coordinates.
   */
  function prepareLocal(
    ring: IAutoMovieMotionHumanKickboxingRing.IRing,
  ): (p: IAutoMovieVector3) => [number, number] {
    const r: number = (ring.yaw * Math.PI) / 180;
    const c: number = Math.cos(r);
    const s: number = Math.sin(r);
    return (p: IAutoMovieVector3): [number, number] => {
      const dx: number = p.x - ring.centre.x;
      const dz: number = p.z - ring.centre.z;
      return [dx * c - dz * s, dx * s + dz * c];
    };
  }
}

/*
 * The alternatives of `OfProp`'s site.
 */
type OfProp = "subject" | "frame" | "affordances";
