import {
  AutoMovieCoreEntity,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreMotionTrajectoryPlanner,
} from "@automovie/core";
import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import {
  AutoMovieArchetypeCart,
  AutoMovieArchetypeOx,
} from "@automovie/archetypes";
import { nclose, vclose } from "@automovie/config";

import type {
  IAutoMovieMotionAnimalDraft,
  IAutoMovieMotionMoved,
  IAutoMovieMotionTrajectory,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionAnimalDraft } from "./AutoMovieMotionAnimalDraft";
import { AutoMovieMotionQuadrupedGait } from "../../legged/quadruped/AutoMovieMotionQuadrupedGait";
import { playMovement } from "../../../internal/test/motions/entity/playMovement";
import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";

/**
 * A yoked ox walks its route and its cart stays on the ox's hitch from the
 * ox's first second to its last; a hitch the ox does not have is refused.
 */
test("a draft cart stays on the walking ox's hitch", (): void => {
  const ox = requireArchetypeFixture(
    AutoMovieArchetypeOx.create(
      {
        ...AutoMovieArchetypeOx.REFERENCE,
        equipment: {
          yoke: {
            width: 0.9,
            radius: 0.03,
            neckAt: 0.22,
            clearance: 0.012,
            hook: { radius: 0.01, opening: 0.06, depth: 0.05 },
          },
        },
      },
      73,
    ),
  );
  const entity = AutoMovieCoreEntity.fromModel(ox);
  const rest = AutoMovieCoreEntity.prepare(entity).pose({
    root: {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
    links: {},
    travels: {},
  });
  // Catavitello et al. (2018), eLife 7:e38190, Table 1: the stock ox has a
  // single absolute walk point, independent of its height.
  const route: IAutoMovieMotionTrajectory.IResult =
    AutoMovieCoreMotionTrajectoryPlanner.plan({
      start: { x: 0, z: 0, heading: 0 },
      legs: [{ kind: "straight", length: 4 }],
      cruise: 0.71,
      startSpeed: 0.71,
      endSpeed: 0.71,
    });
  if (!route.success) assert.fail(route.errors[0]!.reason);
  const cart = requireArchetypeFixture(
    AutoMovieArchetypeCart.create({ kind: "cart" }, 73),
  );
  const vehicle = requireArchetypeFixture(AutoMovieArchetypeCart.towed(cart));
  const animal = {
    entity,
    table: AutoMovieMotionQuadrupedGait.TABLES.ox,
    body: {
      withers: ox.dimensions.withersHeight!,
      hip: rest.links.leftHindFemur!.position.y,
      mass: ox.properties.mass,
    },
    trajectory: route.value,
    neck: "neck",
  };
  const draft = (site: string): ReturnType<typeof playMovement> =>
    playMovement(
      AutoMovieMotionAnimalDraft.prepare({
        animal,
        cart: { entity: AutoMovieCoreEntity.fromModel(cart), vehicle, site },
      } as IAutoMovieMotionAnimalDraft.IProps<string, string, string, string>),
    );

  const moved = draft("hitch");
  if (!moved.success)
    assert.fail(moved.errors.map((error) => JSON.stringify(error)).join("\n"));
  const [walker, drawn]: readonly IAutoMovieMotionMoved.IBody[] =
    moved.value.bodies;
  assert.ok(walker !== undefined && drawn !== undefined, "two bodies move");
  assert.ok(nclose(drawn.start, walker.start));
  assert.ok(nclose(drawn.end, walker.end));
  const hitch = AutoMovieCoreEntity.prepareReader({ ...walker, entity }).site(
    "hitch",
  );
  for (const time of [walker.start, (walker.start + walker.end) / 2, walker.end]) {
    const coupling = AutoMovieGeometryRigidTransform.preparePoint(
      drawn.pose(time).root,
    )(vehicle.coupling);
    assert.ok(
      vclose(coupling, hitch(time).position, AutoMovieCoreFilmTolerance.SITE),
      `the cart leaves the hitch at ${time} s`,
    );
  }

  const absent = draft("missing");
  assert.equal(absent.success, false);
  assert.ok(
    absent.errors.some((error) => JSON.stringify(error).includes("site")),
    JSON.stringify(absent.errors),
  );
});
