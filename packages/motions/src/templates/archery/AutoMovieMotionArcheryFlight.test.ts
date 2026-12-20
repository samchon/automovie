import { AutoMovieArchetypeArrow } from "@automovie/archetypes";
import type { IAutoMovieMotionMoved, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import {
  type IMovementModel,
  movementModel,
  playMovement,
} from "../../internal/test/motions/entity/playMovement";
import { AutoMovieMotionProjectile } from "../../primitives/entity/prop/AutoMovieMotionProjectile";
import { AutoMovieMotionArcheryFlight } from "./AutoMovieMotionArcheryFlight";

/**
 * An arrow shot at a butt standing in its path leaves from the nock's place,
 * strikes the butt before the ground, and stays where it struck.
 */
test("archery flight prepare stops the arrow in the first target it strikes", (): void => {
  const arrow: IMovementModel = movementModel(
    // Synthetic grip and circular-reference drag inputs for this trajectory case.
    AutoMovieArchetypeArrow.create({
      location: { file: "packages/motions/src/templates/archery/AutoMovieMotionArcheryFlight.test.ts", line: 21, column: 5 },
      id: "arrow", model: "westminster", length: 0.78, pinch: 0.03, dragCoefficient: 1.5,
    }),
  );
  const origin: IAutoMovieVector3 = { x: 0, y: 1.2, z: 0 };
  const moved = playMovement(
    AutoMovieMotionArcheryFlight.prepare({
      model: arrow.reference,
      motion: {
        origin,
        velocity: { x: 0, y: 0, z: 20 },
        start: 0,
        duration: 1,
        length: 0.78,
        roll: { x: 0, y: 0, z: 0, w: 1 },
        embed: AutoMovieMotionProjectile.EMBED.arrow,
        floor: 0,
        targets: [
          {
            type: "plane",
            id: "butt",
            point: { x: 0, y: 1.2, z: 5 },
            normal: { x: 0, y: 0, z: -1 },
          },
        ],
      },
    }),
    arrow,
  );
  assert.ok(moved.success, moved.success ? undefined : JSON.stringify(moved.errors));
  const body: IAutoMovieMotionMoved.IBody | undefined = moved.value.bodies[0];
  assert.ok(body !== undefined);
  assert.equal(body.entity?.id, arrow.reference.id);
  assert.deepEqual(body.pose(body.start).root.position, origin);
  const names: string[] = body.instants.map(({ name }) => name);
  assert.ok(names.includes("impact:butt"), `no butt among ${names}`);
  assert.ok(!names.includes("impact:ground"), `the ground among ${names}`);
  const impact: number | undefined = body.instants.find(
    ({ name }) => name === "impact",
  )?.time;
  assert.ok(impact !== undefined && impact > body.start && impact < body.end);
  assert.ok(body.pose(impact).root.position.z > origin.z);
  assert.deepEqual(
    body.pose((impact + body.end) / 2).root,
    body.pose(body.end).root,
  );
});
