import { AutoMovieArchetypeInsect } from "@automovie/archetypes";
import { AutoMovieCoreEntity } from "@automovie/core";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionFlock } from "./AutoMovieMotionFlock";
import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";

/**
 * Pin that the swarm carries stock insect archetypes on its member frames.
 *
 * The swarm plans one world frame per insect, with no rig of its own. Each
 * honey bee is its archetype's lowered entity, posed with that frame as its
 * root, and each wing hinge rides its body rigidly, as far from the root as
 * drawn.
 */
test("the swarm carries stock honey bee archetypes on its member frames", (): void => {
  const insect = requireArchetypeFixture(AutoMovieArchetypeInsect.create());
  const prepared = AutoMovieCoreEntity.prepare(AutoMovieCoreEntity.fromModel(insect));
  const length: number = insect.dimensions.length ?? Number.NaN;
  const result = AutoMovieMotionFlock.swarm({
    agents: [
      { at: { x: 0, y: 1.5, z: 0 }, velocity: { x: 0.5, y: 0, z: 0.5 } },
      { at: { x: 0.1, y: 1.55, z: 0.05 }, velocity: { x: -0.5, y: 0.1, z: 0 } },
      { at: { x: -0.05, y: 1.45, z: 0.1 }, velocity: { x: 0, y: -0.1, z: -0.5 } },
    ],
    repulsion: 4 * length,
    attraction: 0.5,
    speed: 1,
    turn: 360,
    vision: 360,
    noise: 10,
    seed: "honey-bee-swarm",
    start: 2,
    end: 4,
  });
  if (!result.success) assert.fail(result.errors.map(({ path, reason }) => `${path}: ${reason}`).join("\n"));
  const reach: Record<string, number> = Object.fromEntries(
    (["leftWing", "rightWing"] as const).map((id): [string, number] => {
      const at = insect.affordance(id).frame.translation;
      return [id, Math.hypot(at.x, at.y, at.z)];
    }),
  );
  assert.equal(result.value.agents.length, 3);
  for (const plan of result.value.agents)
    for (const t of [2, 3, 4]) {
      const root = plan.at(t).transform;
      const links = prepared.pose({ root, links: {}, travels: {} }).links;
      for (const [id, distance] of Object.entries(reach)) {
        const at = links[id]!.position;
        const offset: number = Math.hypot(
          at.x - root.position.x,
          at.y - root.position.y,
          at.z - root.position.z,
        );
        assert.ok(Math.abs(offset - distance) <= 1e-9, `${id} at ${t} s: ${offset}`);
      }
    }
});
