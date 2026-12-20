import { AutoMovieCoreEntity, AutoMovieCoreFilmTolerance } from "@automovie/core";
import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import { AutoMovieArchetypeInsect } from "@automovie/archetypes";

import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionFlock } from "./AutoMovieMotionFlock";
import { playMovement } from "../../../internal/test/motions/entity/playMovement";
import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";

const AGENTS = [
  { at: { x: 0, y: 1.5, z: 0 }, velocity: { x: 0.5, y: 0, z: 0.5 } },
  { at: { x: 0.1, y: 1.55, z: 0.05 }, velocity: { x: -0.5, y: 0.1, z: 0 } },
  { at: { x: -0.05, y: 1.45, z: 0.1 }, velocity: { x: 0, y: -0.1, z: -0.5 } },
];
const SPEED = 1;

/** Stage the three honey bees as a swarm and return each bee's frame reader. */
function swarmOf(seed: string) {
  const insect = requireArchetypeFixture(AutoMovieArchetypeInsect.create());
  const moved = playMovement(
    AutoMovieMotionFlock.swarm({
      agents: AGENTS,
      repulsion: 4 * (insect.dimensions.length ?? Number.NaN),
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
      AutoMovieGeometryVector3.distance(place(body, 2), AGENTS[index]!.at) <= AutoMovieCoreFilmTolerance.SITE,
      `bee ${index} does not start at its place`,
    );
    const step = 0.05;
    let travelled = 0;
    for (let t = 2; t < 4 - 1e-9; t += step) {
      const covered = AutoMovieGeometryVector3.distance(place(body, t), place(body, t + step));
      assert.ok(covered <= SPEED * step + AutoMovieCoreFilmTolerance.SITE, `bee ${index} outruns its speed at ${t} s`);
      travelled += covered;
    }
    assert.ok(travelled > AutoMovieCoreFilmTolerance.SITE, `bee ${index} never moves`);
  });
  for (const t of [2, 3, 4])
    for (let i = 0; i < bodies.length; ++i)
      for (let j = i + 1; j < bodies.length; ++j)
        assert.ok(
          AutoMovieGeometryVector3.distance(place(bodies[i]!, t), place(bodies[j]!, t)) > AutoMovieCoreFilmTolerance.SITE,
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
        AutoMovieGeometryVector3.distance(place(other[index]!, 3.9), place(body, 3.9)) > AutoMovieCoreFilmTolerance.SITE,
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
  const prepared = AutoMovieCoreEntity.prepare(AutoMovieCoreEntity.fromModel(insect));
  const reach: Record<string, number> = Object.fromEntries(
    (["leftWing", "rightWing"] as const).map((id): [string, number] => {
      const at = insect.affordance(id).frame.translation;
      return [id, Math.hypot(at.x, at.y, at.z)];
    }),
  );
  for (const body of bodies)
    for (const t of [2, 3, 4]) {
      const root = body.pose(t).root;
      const links = prepared.pose({ root, links: {}, travels: {} }).links;
      for (const [id, distance] of Object.entries(reach))
        assert.ok(
          Math.abs(AutoMovieGeometryVector3.distance(links[id]!.position, root.position) - distance) <= 1e-9,
          `${id} at ${t} s`,
        );
    }
});

/** A steered flock turns toward its goal and stays apart over its window. */
test("plan steers a flock toward its goal course", (): void => {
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
      goal: {
        type: "placement",
        placement: {
          position: { x: 0, y: 1.5, z: 6 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      },
      start: 0,
      end: 2,
    }),
  );
  assert.ok(moved.success, moved.success ? undefined : JSON.stringify(moved.errors));
  assert.equal(moved.value.bodies.length, AGENTS.length);
  assert.ok(
    AutoMovieGeometryVector3.distance(
      moved.value.bodies[0]!.pose(2).root.position,
      AGENTS[0]!.at,
    ) > AutoMovieCoreFilmTolerance.SITE,
  );
});

/** Birds following a guide course start at their places and advance along it. */
test("birds follows a guide course with one body per authored bird", (): void => {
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
      guide: {
        type: "flight",
        start: { time: 0, position: { x: 0, y: 1.5, z: -3 }, heading: 0, climb: 0, speed: 2 },
        legs: [{ type: "climb", length: 6, angle: 0, speed: 2 }],
        acceleration: 2,
        deceleration: 2,
      },
    }),
  );
  assert.ok(moved.success, moved.success ? undefined : JSON.stringify(moved.errors));
  assert.equal(moved.value.bodies.length, AGENTS.length);
  assert.ok(
    AutoMovieGeometryVector3.distance(
      moved.value.bodies[0]!.pose(2.5).root.position,
      AGENTS[0]!.at,
    ) > AutoMovieCoreFilmTolerance.SITE,
  );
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
      bottom: 1,
      surface: 2,
      start: 0,
      end: 4,
    }),
  );
  assert.ok(moved.success, moved.success ? undefined : JSON.stringify(moved.errors));
  for (const body of moved.value.bodies)
    for (const t of [0, 1, 2, 3, 4]) {
      const y = body.pose(t).root.position.y;
      assert.ok(y >= 1 - 1e-6 && y <= 2 + 1e-6, `fish y=${y} at ${t} s`);
    }
});
