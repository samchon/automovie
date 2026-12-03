import {
  type AutoMovieEngineXpbdBody,
  AutoMovieEngineXpbdWorld,
} from "@automovie/engine";
import type {
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalShape,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

/**
 * A joined pair never collides, in a created world and in one restored from its
 * snapshot (`AutoMovieEngineXpbdWorld.createJoint`, `.adoptJoint`,
 * `.restoreSnapshot`, `.step`): the world records each joint's pair once, when
 * the joint joins it, and the restore path must record it too.
 *
 * Scenarios:
 *
 * 1. Three pairwise overlapping dynamic spheres, the first two joined: one step
 *    reports contacts only between unjoined bodies.
 * 2. The world restored from a snapshot taken before that step reports the same
 *    pairs, and both worlds leave the same snapshot bytes.
 */
export function test_engine_physics_xpbd_joined_pairs(): void {
  const world: AutoMovieEngineXpbdWorld = new AutoMovieEngineXpbdWorld({
    x: 0,
    y: 0,
    z: 0,
  });
  world.timestep = 1 / 1920;
  // A triangle 0.15 m on a side: every pair overlaps, no centre inside
  // another ball.
  const bodies: AutoMovieEngineXpbdBody[] = [
    [0, 1],
    [0.15, 1],
    [0.075, 1.13],
  ].map(([x, y]: number[]): AutoMovieEngineXpbdBody => {
    const body: AutoMovieEngineXpbdBody = world.createBody(true, {
      position: { x: x!, y: y!, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    });
    body.setMass(
      1,
      { x: 0, y: 0, z: 0 },
      { x: 0.004, y: 0.004, z: 0.004 },
      { x: 0, y: 0, z: 0, w: 1 },
    );
    world.createCollider(body, SPHERE, 0.5, 0, false);
    return body;
  });
  world.createJoint(JOINT, bodies[0]!, bodies[1]!);
  const restored: AutoMovieEngineXpbdWorld =
    AutoMovieEngineXpbdWorld.restoreSnapshot(world.takeSnapshot());
  world.prepareStep()();
  restored.prepareStep()();
  TestValidator.equals(
    "joined pairs stay apart in created and restored worlds",
    {
      created: pairs(world),
      restored: pairs(restored),
      bytes: same(world.takeSnapshot(), restored.takeSnapshot()),
    },
    { created: ["0:2", "1:2"], restored: ["0:2", "1:2"], bytes: true },
  );
}

/** A 0.1 m sphere at its body's centre. */
const SPHERE: IAutoMoviePhysicalShape = {
  id: "ball",
  material: "solid",
  kind: "sphere",
  radius: 0.1,
  transform: {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  },
};

/** A free hinge from the first ball's centre to the second's. */
const JOINT: IAutoMoviePhysicalJoint = {
  id: "hinge",
  parent: "first",
  child: "second",
  parentFrame: {
    position: { x: 0.15, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  },
  childFrame: {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  },
  axes: [
    {
      axis: "z",
      minimum: -Math.PI,
      maximum: Math.PI,
      stiffness: 0,
      damping: 0,
      maximumTorque: 0,
      channel: "hinge",
    },
  ],
};

/** The last step's touching body pairs, by creation index, once each. */
function pairs(world: AutoMovieEngineXpbdWorld): string[] {
  return [
    ...new Set(
      world
        .lastContacts()
        .map(
          (contact: AutoMovieEngineXpbdWorld.IContact): string =>
            `${world.bodies.indexOf(contact.a.body)}:${world.bodies.indexOf(contact.b.body)}`,
        ),
    ),
  ];
}

/** Whether two byte arrays are equal. */
function same(a: Uint8Array, b: Uint8Array): boolean {
  return (
    a.length === b.length &&
    a.every((v: number, i: number): boolean => v === b[i])
  );
}
