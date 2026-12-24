import { AutoMovieArchetypeInsect } from "@automovie/archetypes";

import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type { IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { onTestFinished, test } from "vitest";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionFlock } from "./AutoMovieMotionFlock";
import { type IMovementModel, movementDimensions, movementModel, playMovement } from "../../../internal/test/motions/entity/playMovement";

const AGENTS = [
  { at: { x: 0, y: 1.5, z: 0 }, velocity: { x: 0.5, y: 0, z: 0.5 } },
  { at: { x: 0.1, y: 1.55, z: 0.05 }, velocity: { x: -0.5, y: 0.1, z: 0 } },
  { at: { x: -0.05, y: 1.45, z: 0.1 }, velocity: { x: 0, y: -0.1, z: -0.5 } },
];
const SPEED: number = 1;
const SITE: number = AutoMovieGeometryFilmToleranceOperations.FILM_SITE;

function separation(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

/** Stage the three honey bees as a swarm and return each bee's frame reader. */
function swarmOf(seed: string) {
  const insect: IMovementModel = movementModel(AutoMovieArchetypeInsect.create({ location: here() }, 1));
  const length: number | undefined = movementDimensions(insect).length;
  assert.ok(length !== undefined);
  const moved = playMovement(
    AutoMovieMotionFlock.swarm({
      agents: AGENTS,
      repulsion: 4 * length,
      attraction: 0.5,
      speed: SPEED,
      turn: 360,
      vision: 360,
      noise: 10,
      seed,
      start: 2,
      end: 4,
    }),
  );
  if (!moved.success) assert.fail(moved.errors.map((error) => JSON.stringify(error)).join("\n"));
  return { insect, bodies: moved.value.bodies };
}

const place = (body: ReturnType<typeof swarmOf>["bodies"][number], t: number): IAutoMovieVector3 =>
  body.pose(t).root.position;

/**
 * The swarm's promise, read off the compiled film: every bee starts where the
 * author put it, none outruns the speed it was given, the bees move and keep
 * apart, and the same seed repeats the swarm while another seed changes it.
 */
test("the swarm starts each bee where it was placed, within its speed, apart and repeatable", (): void => {
  const { bodies } = swarmOf("honey-bee-swarm");
  assert.equal(bodies.length, AGENTS.length);
  bodies.forEach((body, index) => {
    assert.ok(
      separation(place(body, 2), AGENTS[index]!.at) <= SITE,
      `bee ${index} does not start at its place`,
    );
    const step = 0.05;
    let travelled = 0;
    for (let t = 2; t < 4 - 1e-9; t += step) {
      const covered = separation(place(body, t), place(body, t + step));
      assert.ok(covered <= SPEED * step + SITE, `bee ${index} outruns its speed at ${t} s`);
      travelled += covered;
    }
    assert.ok(travelled > SITE, `bee ${index} never moves`);
  });
  for (const t of [2, 3, 4])
    for (let i = 0; i < bodies.length; ++i)
      for (let j = i + 1; j < bodies.length; ++j)
        assert.ok(
          separation(place(bodies[i]!, t), place(bodies[j]!, t)) > SITE,
          `bees ${i} and ${j} share a place at ${t} s`,
        );
  const again = swarmOf("honey-bee-swarm").bodies;
  const other = swarmOf("another-swarm").bodies;
  bodies.forEach((body, index) => {
    assert.deepEqual(place(again[index]!, 3.3), place(body, 3.3), `bee ${index} differs on the same seed`);
  });
  assert.ok(
    bodies.some(
      (body, index) =>
        separation(place(other[index]!, 3.9), place(body, 3.9)) > SITE,
    ),
    "another seed leaves the swarm unchanged",
  );
});

/**
 * Each bee is the archetype's lowered entity posed on its member frame: each
 * wing hinge rides the body rigidly, as far from the root as drawn.
 */
test("the swarm carries stock honey bee archetypes on its member frames", (): void => {
  const { insect, bodies } = swarmOf("honey-bee-swarm");
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  onTestFinished(() => compiler.close());
  const sites: string[] = ["leftWing", "rightWing"];
  const prepared = compiler.model.prepare(insect.declaration, { tables: ["site"], sites });
  if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
  const wing = (id: string, root: IAutoMovieRigidTransform): IAutoMovieVector3 => {
    const sample = prepared.value.read({
      type: "site",
      id,
      state: {},
      placement: {
        translation: root.position,
        rotation: root.rotation,
        scale: { x: 1, y: 1, z: 1 },
      },
    });
    if (!sample.success) assert.fail(JSON.stringify(sample.errors));
    return sample.value.frame.translation;
  };
  const origin: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  for (const id of sites) {
    const distance: number = separation(wing(id, origin), origin.position);
    for (const body of bodies)
      for (const t of [2, 3, 4]) {
        const root: IAutoMovieRigidTransform = body.pose(t).root;
        assert.ok(
          Math.abs(separation(wing(id, root), root.position) - distance) <= 1e-9,
          `${id} at ${t} s`,
        );
      }
  }
});

/** A steered flock gets nearer to its goal and flies round what stands in its way. */
test("plan steers a flock toward its goal course and round an obstacle", (): void => {
  const moved = playMovement(
    AutoMovieMotionFlock.plan({
      agents: AGENTS,
      repulsion: 0.14,
      orientation: 0.4,
      attraction: 0.9,
      speed: SPEED,
      turn: 360,
      vision: 360,
      noise: 10,
      seed: "flock-plan",
      goal: standing(GOAL),
      lead: 1,
      obstacles: [{ centre: standing(TREE), radius: 0.4, fear: 0.4 }],
      start: 0,
      end: 5,
    }),
  );
  assert.ok(moved.success, moved.success ? undefined : JSON.stringify(moved.errors));
  assert.equal(moved.value.bodies.length, AGENTS.length);
  for (const [i, body] of moved.value.bodies.entries()) {
    const nearer: number = separation(AGENTS[i]!.at, GOAL) - separation(place(body, 5), GOAL);
    assert.ok(nearer > 2, `bird ${i} comes ${nearer} m nearer in 5 s at 1 m/s`);
    for (let t = 0; t <= 5; t += 0.1)
      assert.ok(separation(place(body, t), TREE) >= 0.4 - SITE, `bird ${i} flies into the obstacle at ${t} s`);
  }
});

const GOAL: IAutoMovieVector3 = { x: 0, y: 1.5, z: 6 };
const TREE: IAutoMovieVector3 = { x: 0, y: 1.5, z: 2.5 };

function standing(position: IAutoMovieVector3) {
  return { type: "placement" as const, placement: { position, rotation: { x: 0, y: 0, z: 0, w: 1 } } };
}

/** Birds start at their places and go the way of their guide, whichever way that is. */
test.each([[0, 1], [180, -1]] as const)("birds follow a guide that flies on heading %s", (heading, way): void => {
  const moved = playMovement(
    AutoMovieMotionFlock.birds({
      agents: AGENTS,
      repulsion: 0.14,
      orientation: 0.4,
      attraction: 0.9,
      speed: SPEED,
      turn: 360,
      vision: 360,
      noise: 10,
      seed: "guided-flock",
      lead: 1,
      guide: {
        type: "flight",
        start: { time: 0, position: { x: 0, y: 1.5, z: way }, heading, climb: 0, speed: 2 },
        legs: [{ type: "climb", length: 6, angle: 0, speed: 2 }],
        acceleration: 2,
        deceleration: 2,
      },
    }),
  );
  assert.ok(moved.success, moved.success ? undefined : JSON.stringify(moved.errors));
  assert.equal(moved.value.bodies.length, AGENTS.length);
  for (const [i, body] of moved.value.bodies.entries()) {
    assert.ok(separation(place(body, 0), AGENTS[i]!.at) <= SITE, `bird ${i} does not start at its place`);
    const along: number = (place(body, 3).z - AGENTS[i]!.at.z) * way;
    assert.ok(along > 1.5, `bird ${i} goes ${along} m after its guide in 3 s at 1 m/s`);
  }
});

/** A fish school stays between its bottom and surface throughout its window. */
test("school keeps every fish between its floor and ceiling", (): void => {
  const moved = playMovement(
    AutoMovieMotionFlock.school({
      agents: AGENTS,
      repulsion: 0.14,
      orientation: 0.4,
      attraction: 0.9,
      speed: SPEED,
      turn: 360,
      vision: 360,
      noise: 10,
      seed: "fish-school",
      // Narrow enough that the free school would leave it.
      bottom: 1.4,
      surface: 1.6,
      start: 0,
      end: 4,
    }),
  );
  assert.ok(moved.success, moved.success ? undefined : JSON.stringify(moved.errors));
  for (const body of moved.value.bodies)
    for (let t = 0; t <= 4; t += 0.1) {
      const y = body.pose(t).root.position.y;
      assert.ok(y >= 1.4 - 1e-6 && y <= 1.6 + 1e-6, `fish y=${y} at ${t} s`);
    }
});

/** A larger, faster flock obeys the same words, and none flies at no speed. */
test("every kind of flock keeps its own speed at any size and refuses to move without one", (): void => {
  const agents = Array.from({ length: 8 }, (_, i) => ({
    at: { x: (i % 4) * 3, y: 20 + (i % 2), z: Math.floor(i / 4) * 3 }, velocity: { x: 0, y: 0, z: 1 },
  }));
  const flocks = (speed: number) => {
    const flock = { agents, repulsion: 1, attraction: 20, speed, turn: 120, vision: 300, noise: 2, seed: "large" };
    return [
      AutoMovieMotionFlock.plan({ ...flock, orientation: 6, goal: standing({ x: 4, y: 20, z: 60 }), start: 1, end: 4 }),
      AutoMovieMotionFlock.birds({ ...flock, orientation: 6, guide: {
        type: "flight", start: { time: 0, position: { x: 4, y: 20, z: 5 }, heading: 0, climb: 0, speed: 8 },
        legs: [{ type: "climb", length: 40, angle: 0, speed: 8 }], acceleration: 2, deceleration: 2,
      } }),
      AutoMovieMotionFlock.school({ ...flock, orientation: 6, bottom: 19, surface: 22, start: 1, end: 4 }),
      AutoMovieMotionFlock.swarm({ ...flock, start: 1, end: 4 }),
    ];
  };
  for (const [kind, movement] of flocks(8).entries()) {
    const moved = playMovement(movement);
    if (!moved.success) assert.fail(JSON.stringify(moved.errors));
    assert.equal(moved.value.bodies.length, agents.length);
    for (const body of moved.value.bodies) {
      const step: number = (body.end - body.start) / 20;
      let way: number = 0;
      for (let i: number = 0; i < 20; ++i) {
        const covered: number = separation(place(body, body.start + i * step), place(body, body.start + (i + 1) * step));
        assert.ok(covered <= 8 * step + SITE, `flock ${kind} outruns its speed in step ${i}`);
        way += covered;
      }
      assert.ok(way > 0.8 * 8 * (body.end - body.start), `flock ${kind} covers ${way} m`);
    }
  }
  for (const movement of flocks(-8)) assert.equal(playMovement(movement).success, false);
});
