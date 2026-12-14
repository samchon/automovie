import { AutoMovieCoreEntity, AutoMovieCoreQuaternion } from "@automovie/core";
import type { IAutoMovieEntity, IAutoMovieRigidTransform } from "@automovie/interface";

/** Chain-body rest geometry and an off-origin placement shared by the stock archetype suites. */
export namespace StockChainFixture {
  /**
   * A chain body's link lengths, head to tail, from its lowered rig at rest: the
   * head's link to the first hinge, each hinge to the next, the last to the tail
   * tip `length` behind the snout.
   *
   * @param entity The lowered archetype.
   * @param count Its links.
   * @param length Snout to tail tip, metres.
   * @returns The links' lengths.
   */
  export function chainLinks(entity: IAutoMovieEntity, count: number, length: number): number[] {
    const rest = chainRest(entity);
    const joints: number[] = [
      0,
      ...Array.from({ length: count - 1 }, (_, i): number => rest[`segment${i + 1}`]!.position.z),
      -length,
    ];
    return joints.slice(1).map((z: number, i: number): number => joints[i]! - z);
  }

  /**
   * A chain body's hinges, head to tail: one fewer than its links.
   *
   * @param count Its links.
   * @returns The hinges' link names.
   */
  export function chainHinges(count: number): string[] {
    return Array.from({ length: count - 1 }, (_, i): string => `segment${i + 1}`);
  }

  /**
   * A chain body's link frames at rest, its root at the origin. The snout, where
   * `chainLinks` starts the head's link, lies at `Z = 0` on the first hinge's
   * line along `+Z`.
   *
   * @param entity The lowered archetype.
   * @returns Each link's frame.
   */
  export function chainRest(entity: IAutoMovieEntity): ReturnType<ReturnType<typeof AutoMovieCoreEntity.prepare>["pose"]>["links"] {
    return AutoMovieCoreEntity.prepare(entity).pose({
      root: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      links: {},
      travels: {},
    }).links;
  }

  /** A placement off the origin, turned 30 degrees about `+Y`. */
  export const PLACEMENT: IAutoMovieRigidTransform = {
    position: { x: 2, y: 0.5, z: -1 },
    rotation: AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(30),
  };
}
