import {
  AutoMovieArchetypeCart,
  AutoMovieArchetypeOx,
} from "@automovie/archetypes";
import { nclose, vclose } from "@automovie/config";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";

import type {
  IAutoMovieRigidTransform,
  IAutoMovieMotionMoved,
  IAutoMovieMotionTrajectory,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionAnimalDraft } from "./AutoMovieMotionAnimalDraft";
import { walkingTable } from "../../../internal/test/motions/walkingTable";
import { type IMovementModel, movementModel, playMovement } from "../../../internal/test/motions/entity/playMovement";

/** A yoked ox on its route and the cart it draws by a named hitch. */
function team(route: IAutoMovieMotionTrajectory.ITrajectory) {
  const ox: IMovementModel = movementModel(
    AutoMovieArchetypeOx.create(
      { location: here(),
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
  const cart: IMovementModel = movementModel(
    AutoMovieArchetypeCart.create({
      location: here(),
      kind: "cart",
      model: "multiUse",
      shaft: "in89",
      mass: 98,
      seatHeight: 1.2954,
      withersHeight: 1.6,
      girth: 1.9,
      saddleBehind: 0.45,
      terretX: 0.08,
      terretHeight: 1.54,
      tugHeight: 1.12,
      draftHeight: 1.016,
      buttockLength: 1.72,
      singleTreeAhead: 0.9,
      halfWidthPerGirth: 0.125735,
      lineGripHeight: 1.55,
      lineGripAhead: 0.35,
    }, 73),
  );
  const animal: AutoMovieMotionAnimalDraft.IProps["animal"] = {
    model: ox.reference,
    table: walkingTable("ox"),
    trajectory: route,
    ground: { type: "plane", height: 0 },
    neck: "neck",
  };
  return (site: string): ReturnType<typeof playMovement> =>
    playMovement(
      AutoMovieMotionAnimalDraft.prepare({
        animal,
        cart: { model: cart.reference, site },
      }),
      ox,
      cart,
    );
}

/**
 * A yoked ox walks its route and its cart stays on the ox's hitch from the
 * ox's first second to its last; a hitch the ox does not have is refused.
 */
test("a draft cart stays on the walking ox's hitch", (): void => {
  // Catavitello et al. (2018), eLife 7:e38190, Table 1: the stock ox has a
  // single absolute walk point, independent of its height.
  const draft = team({
    start: { x: 0, z: 0, heading: 0 },
    legs: [{ kind: "straight", length: 4 }],
    cruise: 0.71,
    startSpeed: 0.71,
    endSpeed: 0.71,
  });
  const moved = draft("hitch");
  if (!moved.success)
    assert.fail(moved.errors.map((error) => JSON.stringify(error)).join("\n"));
  const [walker, drawn]: readonly IAutoMovieMotionMoved.IBody[] =
    moved.value.bodies;
  assert.ok(walker !== undefined && drawn !== undefined, "two bodies move");
  assert.ok(nclose(drawn.start, walker.start));
  assert.ok(nclose(drawn.end, walker.end));
  for (const time of [walker.start, (walker.start + walker.end) / 2, walker.end]) {
    const hitch: IAutoMovieRigidTransform | null = walker.frame("site", "hitch", time);
    const coupling: IAutoMovieRigidTransform | null = drawn.frame("site", "coupling", time);
    assert.ok(hitch && coupling);
    assert.equal(walker.frame("site", "missing", time), null);
    assert.ok(
      vclose(coupling.position, hitch.position, 0.005),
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

/** The cart is drawn round a bend after its ox and stays on the hitch all the way. */
test("a draft cart follows its ox round a bend", (): void => {
  const moved = team({
    start: { x: 3, z: -2, heading: 90 },
    legs: [{ kind: "straight", length: 1 }, { kind: "turn", radius: 6, angle: 40 }],
    cruise: 0.71,
    startSpeed: 0.71,
    endSpeed: 0.71,
  })("hitch");
  if (!moved.success) assert.fail(JSON.stringify(moved.errors));
  const [walker, drawn]: readonly IAutoMovieMotionMoved.IBody[] = moved.value.bodies;
  assert.ok(walker !== undefined && drawn !== undefined, "two bodies move");
  for (let i: number = 0; i <= 20; ++i) {
    const time: number = walker.start + (walker.end - walker.start) * i / 20;
    const hitch: IAutoMovieRigidTransform | null = walker.frame("site", "hitch", time);
    const coupling: IAutoMovieRigidTransform | null = drawn.frame("site", "coupling", time);
    assert.ok(hitch && coupling && vclose(coupling.position, hitch.position, 0.005), `the cart leaves the hitch at ${time} s`);
  }
  // It turns after the ox, for its wheels cut the corner.
  const turned = (body: IAutoMovieMotionMoved.IBody): number =>
    AutoMovieGeometryQuaternion.angle(body.pose(walker.start).root.rotation, body.pose(walker.end).root.rotation) * 180 / Math.PI;
  assert.ok(turned(drawn) > 5 && turned(drawn) < turned(walker) + 1, `${turned(drawn)} after ${turned(walker)} degrees`);
});
