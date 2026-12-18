import { AutoMovieArchetypeHorse } from "@automovie/archetypes";
import {
  AutoMovieCoreEntity,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreMotionTrajectoryPlanner,
  AutoMovieCoreQuaternion,
} from "@automovie/core";
import type {
  AutoMovieQuadrupedLink,
  IAutoMovieEntity,
  IAutoMovieMotionMovementLegged,
  IAutoMovieMotionTrajectory,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { playMovementRig } from "../../../internal/test/motions/entity/playMovement";
import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";
import { AutoMovieMotionEquineRide } from "./AutoMovieMotionEquineRide";
import { AutoMovieMotionLegged } from "./AutoMovieMotionLegged";
import { AutoMovieMotionQuadrupedGait } from "./AutoMovieMotionQuadrupedGait";

/** One horse walking a straight road north, at its table's walking speed. */
function walkingHorse(id: string) {
  const model = requireArchetypeFixture(AutoMovieArchetypeHorse.create(undefined, 3));
  const entity: IAutoMovieEntity<AutoMovieQuadrupedLink> = {
    ...(AutoMovieCoreEntity.fromModel(model) as IAutoMovieEntity<AutoMovieQuadrupedLink>),
    id,
  };
  const rest = AutoMovieCoreEntity.prepare(entity).pose({
    root: { position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieCoreQuaternion.identity() },
    links: {},
    travels: {},
  });
  const table = AutoMovieMotionQuadrupedGait.TABLES.horse;
  const speed: number = table.gaits.walk!.rows[0]!.speed;
  const route: IAutoMovieMotionTrajectory.IResult = AutoMovieCoreMotionTrajectoryPlanner.plan({
    start: { x: 0, z: 0, heading: 0 },
    legs: [{ kind: "straight", length: 12 }],
    cruise: speed,
    startSpeed: speed,
    endSpeed: speed,
  });
  if (!route.success) assert.fail(route.errors[0]!.reason);
  return {
    speed,
    route: route.value,
    walk: {
      table,
      body: {
        withers: model.dimensions.withersHeight!,
        hip: rest.links.leftHindFemur.position.y,
        mass: model.properties.mass,
      },
      entity,
    },
  };
}

test("a four-in-hand stands each horse its spacings beside the pole and its ranks ahead, and all walk on", (): void => {
  const lead = walkingHorse("pole");
  const pole: IAutoMovieMotionMovementLegged = AutoMovieMotionLegged.move({
    ...lead.walk,
    trajectory: lead.route,
  });
  const spacing = 1;
  const length = 3;
  // Wheelers left then right, then the leaders; only the off leader keeps
  // its root a further 0.2 m before its rank's line.
  const aheads: readonly number[] = [0, 0, 0, 0.2];
  const team = AutoMovieMotionEquineRide.team({
    pole,
    hitch: "fourInHand",
    spacing,
    length,
    horses: aheads.map((ahead, index) => ({
      ...walkingHorse(`horse-${index}`).walk,
      ahead,
    })),
  });
  assert.equal(team.length, 4);

  const plans = team.map((movement) => playMovementRig(movement));
  const at = (time: number): IAutoMovieVector3[] =>
    plans.map((plan) => plan.pose(time).root.position);
  const [wheelLeft, wheelRight, leadLeft, leadRight] = at(1) as [
    IAutoMovieVector3,
    IAutoMovieVector3,
    IAutoMovieVector3,
    IAutoMovieVector3,
  ];
  const tolerance: number = AutoMovieCoreFilmTolerance.SITE;
  const near = (actual: number, expected: number, what: string): void =>
    assert.ok(Math.abs(actual - expected) <= tolerance, `${what}: ${actual}, not ${expected}`);
  // Heading north, left is +X and ahead is +Z.
  near(wheelLeft.x - wheelRight.x, spacing, "wheelers abreast");
  near(wheelLeft.z - wheelRight.z, 0, "wheelers level");
  near(leadLeft.x - leadRight.x, spacing, "leaders abreast");
  near(leadRight.z - leadLeft.z, 0.2, "off leader further on");
  near(leadLeft.z - wheelLeft.z, length, "a rank ahead");
  near(leadLeft.x - wheelLeft.x, 0, "in file");

  const later: IAutoMovieVector3[] = at(2);
  [wheelLeft, wheelRight, leadLeft, leadRight].forEach((before, index) =>
    assert.ok(later[index]!.z - before.z > lead.speed / 2, `horse ${index} walks on`),
  );
});
