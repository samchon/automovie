import {
  AutoMovieEngineMotionSecondary,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieSecondaryChain,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * A secondary chain's tip never enters a sphere, capsule or plane collider,
 * inflated by the joint's radius, and keeps its segment's length while it
 * clears.
 *
 * Scenarios:
 *
 * 1. A hanging segment whose rest tip lies on a plane through its root, with a
 *    0.05 m joint radius, turns to the rim `x = 0.05`, `y = -sqrt(0.5² -
 *    0.05²)`, worked by hand.
 * 2. An anchor accelerating along `+X` throws a hanging segment's tip back into a
 *    sphere, a capsule and a plane that ride behind it. At 241 seconds across
 *    the motion the free chain enters each collider, and the collided chain
 *    keeps every tip outside by at most rounding, 1e-12 m, at its 0.5 m
 *    length.
 */
export function test_engine_motion_secondary_collider(): void {
  // 1. The plane's rim, in closed form.
  const still: IAutoMovieSecondaryChain.IPrepared = prepared({
    root: { x: 0, y: 0, z: 0 },
    joints: [joint(0.05)],
    anchor: (): IAutoMovieTransform => frame(0),
    colliders: (): readonly IAutoMovieSecondaryChain.ICollider[] => [
      {
        type: "plane",
        point: { x: 0, y: 0, z: 0 },
        normal: { x: 1, y: 0, z: 0 },
      },
    ],
    from: 0,
    to: 1,
  });
  TestValidator.predicate(
    "a plane turns the tip to its rim",
    vclose(
      still.sample(0.5).segments[0]!.tip,
      { x: 0.05, y: -Math.sqrt(0.25 - 0.0025), z: 0 },
      1e-12,
    ),
  );

  // 2. A swept tip against each collider kind.
  const behind: readonly IShape[] = [
    {
      title: "sphere",
      collider: (
        root: IAutoMovieVector3,
      ): IAutoMovieSecondaryChain.ICollider => ({
        type: "sphere",
        centre: AutoMovieEngineVector3.add(root, { x: -0.35, y: -0.3, z: 0 }),
        radius: 0.12,
      }),
    },
    {
      title: "capsule",
      collider: (
        root: IAutoMovieVector3,
      ): IAutoMovieSecondaryChain.ICollider => ({
        type: "capsule",
        from: AutoMovieEngineVector3.add(root, { x: -0.3, y: -0.35, z: -0.2 }),
        to: AutoMovieEngineVector3.add(root, { x: -0.3, y: -0.35, z: 0.2 }),
        radius: 0.08,
      }),
    },
    {
      title: "plane",
      collider: (
        root: IAutoMovieVector3,
      ): IAutoMovieSecondaryChain.ICollider => ({
        type: "plane",
        point: AutoMovieEngineVector3.add(root, { x: -0.15, y: 0, z: 0 }),
        normal: { x: 1, y: 0, z: 0 },
      }),
    },
  ];
  const radius: number = 0.02;
  for (const shape of behind) {
    const props: IAutoMovieSecondaryChain.IProps = {
      root: { x: 0, y: 0, z: 0 },
      joints: [joint(radius)],
      anchor: frame,
      from: 0,
      to: 2,
    };
    const free: IAutoMovieSecondaryChain.IPrepared = prepared(props);
    const held: IAutoMovieSecondaryChain.IPrepared = prepared({
      ...props,
      colliders: (
        seconds: number,
      ): readonly IAutoMovieSecondaryChain.ICollider[] => [
        shape.collider(frame(seconds).translation),
      ],
    });
    let entered: boolean = false;
    let cleared: boolean = true;
    let kept: boolean = true;
    for (let k: number = 0; k <= 240; ++k) {
      const seconds: number = k / 120;
      const collider: IAutoMovieSecondaryChain.ICollider = shape.collider(
        frame(seconds).translation,
      );
      const loose: IAutoMovieSecondaryChain.ISegment =
        free.sample(seconds).segments[0]!;
      const segment: IAutoMovieSecondaryChain.ISegment =
        held.sample(seconds).segments[0]!;
      if (depth(collider, loose.tip) < radius) entered = true;
      if (depth(collider, segment.tip) < radius - 1e-12) cleared = false;
      if (
        !nclose(
          AutoMovieEngineVector3.distance(segment.base, segment.tip),
          0.5,
          1e-12,
        )
      )
        kept = false;
    }
    TestValidator.predicate(`the free tip enters the ${shape.title}`, entered);
    TestValidator.predicate(
      `the tip stays outside the ${shape.title}`,
      cleared,
    );
    TestValidator.predicate(
      `the tip keeps its length by the ${shape.title}`,
      kept,
    );
  }
}

/*
 * One collider kind placed relative to the moving root.
 */
interface IShape {
  title: string;
  collider: (root: IAutoMovieVector3) => IAutoMovieSecondaryChain.ICollider;
}

/*
 * A point's distance outside a collider's surface, metres, negative inside.
 */
function depth(
  collider: IAutoMovieSecondaryChain.ICollider,
  point: IAutoMovieVector3,
): number {
  if (collider.type === "sphere")
    return (
      AutoMovieEngineVector3.distance(point, collider.centre) - collider.radius
    );
  if (collider.type === "plane")
    return AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(point, collider.point),
      collider.normal,
    );
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    collider.to,
    collider.from,
  );
  const share: number = Math.min(
    1,
    Math.max(
      0,
      AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.subtract(point, collider.from),
        axis,
      ) / AutoMovieEngineVector3.dot(axis, axis),
    ),
  );
  return (
    AutoMovieEngineVector3.distance(
      point,
      AutoMovieEngineVector3.addScaled(collider.from, axis, share),
    ) - collider.radius
  );
}

/*
 * A prepared chain, failing the test on a refusal.
 */
function prepared(
  props: IAutoMovieSecondaryChain.IProps,
): IAutoMovieSecondaryChain.IPrepared {
  const result:
    | IAutoMovieSecondaryChain.ISuccess
    | IAutoMovieSecondaryChain.IFailure =
    AutoMovieEngineMotionSecondary.prepare(props);
  if (!result.success) throw new Error(result.reason);
  return result.value;
}

/*
 * A 0.5 m hanging segment, soft enough to lag far behind a hard start.
 */
function joint(radius: number): IAutoMovieSecondaryChain.IJoint {
  return {
    tip: { x: 0, y: -0.5, z: 0 },
    frequency: 0.5,
    damping: 0.2,
    gravity: 0,
    radius,
  };
}

/*
 * The anchor: at rest, then accelerating along `+X` at 4 m/s² from 0.2 s.
 */
function frame(seconds: number): IAutoMovieTransform {
  const moving: number = Math.max(0, seconds - 0.2);
  return {
    translation: { x: 2 * moving * moving, y: 0, z: 0 },
    rotation: AutoMovieEngineQuaternion.identity(),
    scale: { x: 1, y: 1, z: 1 },
  };
}
