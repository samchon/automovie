import {
  AutoMovieArchetypeBasketballHoop,
  AutoMovieArchetypeDeck,
  AutoMovieArchetypeDoor,
} from "@automovie/archetypes";
import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanFrame as Frame,
  AutoMovieMotionHumanObject as MotionObject,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { vclose } from "../../internal/vclose";

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/**
 * Observe stock contact geometry and read an articulation in its own unit.
 *
 * Scenarios:
 * 1. A deck top accepts the centre and boundary within the film height bound.
 *    A low point, an outside point and a vertical surface fail.
 * 2. The door hinge uses the angular film refinement at each film second.
 * 3. A stock hoop's opening supplies a moving ring's radius and orientation.
 */
export async function test_motions_authoring_frame_prop_geometry(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const model = AutoMovieArchetypeDeck.create({ length: 2, beam: 1.4 });
  const deck = MotionObject.prop("top", model, {
    at: { x: 1, y: 0.5, z: 2 },
    yaw: 90,
    fixed: true,
  });
  const vertical = MotionObject.prop("vertical", model, {
    type: "rigid",
    position: deck.frame.position,
    rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(
      90,
    ),
    fixed: true,
  });
  const door = MotionObject.prop("door", AutoMovieArchetypeDoor.create(), {
    at: { x: 0, y: 0, z: 0 },
    yaw: 0,
    fixed: true,
  });
  const hoop = MotionObject.prop(
    "hoop",
    AutoMovieArchetypeBasketballHoop.create(),
    {
      at: { x: 0, y: 0, z: 0 },
      yaw: 0,
    },
    (film) => ({ at: { x: film, y: 0, z: 0 }, yaw: 90 * (film - 4) }),
  );
  const base = motionActionContext(
    body,
    {},
    { offset: 4, props: [deck, vertical, door, hoop] },
  );
  const context: IAutoMovieMotionHumanActionContext = {
    ...base,
    prop: (name) => {
      const reader = base.prop(name);
      return name !== "door"
        ? reader
        : { ...reader, state: (film) => ({ hinge: film }) };
    },
  };
  const onTop = Frame.prepareOnTop(context, { prop: "top", site: "deck" });
  const refinement: number = AutoMovieEngineFilmTolerance.REFINEMENT;
  TestValidator.equals(
    "height within film refinement",
    onTop({
      time: 0,
      point: { x: 1, y: 0.5 + refinement / 2, z: 2 },
    }),
    true,
  );
  TestValidator.equals(
    "footprint includes edge",
    onTop({
      time: 0,
      point: { x: 2, y: 0.5, z: 2 },
    }),
    true,
  );
  TestValidator.equals(
    "below plane",
    onTop({
      time: 0,
      point: { x: 1, y: 0.5 - 2 * refinement, z: 2 },
    }),
    false,
  );
  TestValidator.equals(
    "beyond a rotated top",
    onTop({
      time: 0,
      point: { x: 2.02, y: 0.5, z: 2 },
    }),
    false,
  );
  TestValidator.equals(
    "vertical deck",
    Frame.prepareOnTop(context, { prop: "vertical", site: "deck" })({
      time: 0,
      point: deck.frame.position,
    }),
    false,
  );
  const limit: number = AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE;
  const query = {
    prop: "door",
    sites: ["hinge"],
    articulations: [{ id: "hinge", minimum: 4, maximum: 4 }],
  };
  TestValidator.equals(
    "hinge inside angular refinement",
    Frame.affords(context, { ...query, time: limit / 2 }),
    true,
  );
  TestValidator.equals(
    "hinge outside angular refinement",
    Frame.affords(context, { ...query, time: 2 * limit }),
    false,
  );
  const of: IAutoMovieMotionFrameTarget = {
    type: "site",
    entity: "hoop",
    site: "rimOpening",
  };
  const radius: number = hoop.affordances!.find(
    ({ id }) => id === "rimOpening",
  )!.radius!;
  const centre = Frame.prepareAt(context, { target: of });
  const rim = Frame.prepareAt(context, {
    target: { type: "ring", of, share: 0.25 },
  });
  for (const t of [0, 0.5, 1]) {
    const frame = centre(t);
    const out = AutoMovieEngineQuaternion.rotateVector(frame.rotation, {
      x: 0,
      y: 0,
      z: 1,
    });
    TestValidator.predicate(`stock rim follows the centre at ${t}`,
      vclose(rim(t).position, AutoMovieEngineVector3.addScaled(frame.position, out, radius)) &&
      vclose(AutoMovieEngineQuaternion.rotateVector(rim(t).rotation, UP), out));
  }
}
