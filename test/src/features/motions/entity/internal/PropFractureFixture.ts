import type { AutoMovieEnginePhysicalProp } from "@automovie/engine";
import type { IAutoMovieEntity, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieMotionProp } from "@automovie/motions";

/** Shared sliding cube, split geometry and world bounds for fracture tests. */
export namespace PropFractureFixture {
  /** The cube's fixed root and the added child used in the multi-link refusal. */
  export type Link = "body" | "panel";

  /** The moving cube and authored inputs from which the tests stage fractures. */
  export interface IStageBlock {
    /** Single-root entity that refusal cases can copy with a child link. */
    entity: IAutoMovieEntity<Link>;
    /** Frictionless slide along world +X at two metres per second. */
    motion: AutoMovieEnginePhysicalProp.ISlide;
    /** Placed cube and ordered split sites captured at film second 4.25. */
    props: AutoMovieMotionProp.IFracture<Link>;
  }

  /** Build the quarter-turned cube with a slide from film second 3 to 5. */
  export function stageBlock(): IStageBlock {
    const entity: IAutoMovieEntity<Link> = {
      id: "stage-block",
      profile: null,
      rig: {
        id: "stage-block-rig",
        bones: [
          {
            bone: "body",
            parent: null,
            joint: { type: "fixed" },
            rest: {
              translation: { x: 0, y: 0, z: 0 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
              scale: { x: 1, y: 1, z: 1 },
            },
          },
        ],
      },
      bodies: [],
      sites: [],
      slots: [],
      effectors: [],
    };
    const motion: AutoMovieEnginePhysicalProp.ISlide = {
      surface: {
        point: { x: 0, y: 0, z: 0 },
        normal: { x: 0, y: 1, z: 0 },
        friction: 0,
        resistance: 0,
      },
      from: {
        position: { x: 3, y: 2, z: -4 },
        rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
      },
      velocity: { x: 2, y: 0, z: 0 },
      start: 3,
      end: 5,
    };
    const moving: AutoMovieMotionProp.IRootResult<Link> =
      AutoMovieMotionProp.slide({ entity, motion });
    if (!moving.success) throw new Error(moving.fix);
    const corners: IAutoMovieVector3[] = [];
    for (let i: number = 0; i < 8; ++i)
      corners.push({ x: i & 1, y: (i >> 1) & 1, z: (i >> 2) & 1 });
    const sites: readonly IAutoMovieVector3[] = [
      { x: 5 / 8, y: 1 / 2, z: 1 / 2 },
      { x: 1 / 8, y: 1 / 2, z: 1 / 2 },
    ];
    return {
      entity,
      motion,
      props: {
        source: moving.value,
        time: 4.25,
        geometry: { corners, sites },
      },
    };
  }

  /** Axis-aligned bounds of a placed shard in world metres. */
  export interface IBounds {
    /** Smallest placed vertex coordinate on each world axis. */
    min: IAutoMovieVector3;
    /** Largest placed vertex coordinate on each world axis. */
    max: IAutoMovieVector3;
  }

  /** Place the packed model-space vertices and measure their world-axis extrema. */
  export function bounds(
    vertices: readonly number[],
    place: (p: IAutoMovieVector3) => IAutoMovieVector3,
  ): IBounds {
    const min: IAutoMovieVector3 = { x: Infinity, y: Infinity, z: Infinity };
    const max: IAutoMovieVector3 = { x: -Infinity, y: -Infinity, z: -Infinity };
    for (let i: number = 0; i < vertices.length; i += 3) {
      const { x, y, z }: IAutoMovieVector3 = place({
        x: vertices[i]!,
        y: vertices[i + 1]!,
        z: vertices[i + 2]!,
      });
      min.x = Math.min(min.x, x);
      min.y = Math.min(min.y, y);
      min.z = Math.min(min.z, z);
      max.x = Math.max(max.x, x);
      max.y = Math.max(max.y, y);
      max.z = Math.max(max.z, z);
    }
    return { min, max };
  }
}
