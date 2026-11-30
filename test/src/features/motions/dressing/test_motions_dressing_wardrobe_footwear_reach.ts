import { AutoMovieArchetypeStageFootwear } from "@automovie/archetypes";
import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanWardrobe,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanDress,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { strict as assert } from "node:assert";

import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";

/**
 * Refuse removing a left shoe with the opposite hand when the seated body
 * cannot reach the heel counter within its spine and shoulder limits.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public wardrobe law with a stock shoe on a planted, seated stock body and checks the typed reach refusal.
 * @evidence contracts/development/testing.md#independent-expectations The declared seat, planted ankles and cross-body hand leave the heel counter at least 50 mm beyond the permitted reach.
 */
export async function test_motions_dressing_wardrobe_footwear_reach(): Promise<void> {
  const body = await humanFixtureBody("f-small");
  const standing = motionActionContext(body, {});
  const seat = { at: { x: 0, y: 0.38, z: 0 }, yaw: 0 };
  const root = AutoMovieEngineVector3.subtract(
    seat.at,
    AutoMovieEngineVector3.add(
      body.rest.get("hips")!,
      body.surfaces.sockets.seat.point,
    ),
  );
  function plant(side: AutoMovieHumanSide): IAutoMovieHumanLimbGoal {
    const ankle = standing.entry.feet[side].ankle;
    return {
      ...standing.entry.posture.limbs[`${side}Leg`]!,
      point: { ...ankle, z: 0.26 },
      bend: { x: ankle.x, y: seat.at.y, z: 0.5 },
    };
  }
  const posture: IAutoMovieMotionHumanPosture = {
    ...standing.entry.posture,
    root,
    limbs: { leftLeg: plant("left"), rightLeg: plant("right") },
  };
  const model = AutoMovieArchetypeStageFootwear.create({
    kind: "shoe",
    length: 0.34,
    width: 0.123,
    height: 0.045,
  });
  const shoe: IAutoMovieMotionHumanProp = {
    ...AutoMovieMotionHumanObject.prop("shoe", model, {
      at: { x: 0.1, y: 0, z: 0.26 },
      yaw: 0,
    }),
    worn: {
      subject: "a",
      bone: "leftFoot",
      offset: {
        position: AutoMovieEngineVector3.subtract(
          body.surfaces.sockets.heelLeft.point,
          model.affordance("wear").frame.translation,
        ),
        rotation: AutoMovieEngineQuaternion.identity(),
      },
    },
  };
  const params: IAutoMovieMotionHumanWardrobe = {
    kind: "footwearOff",
    prop: shoe.subject,
    side: "left",
    hand: "right",
  };
  const context = motionActionContext(body, params, {
    posture,
    base: { kind: "seated", seat },
    supports: [
      ...standing.entry.supports,
      { part: "seat", kind: "seat", support: { kind: "ground" } },
    ],
    props: [shoe],
  });
  assert.throws(
    () => AutoMovieMotionHumanDress.wardrobe.plan(context),
    (failure: unknown): boolean =>
      failure instanceof AutoMovieMotionHumanRefusal &&
      failure.kind === "reach" &&
      failure.axis === "prop" &&
      typeof failure.value === "number" &&
      failure.value >= 50,
  );
}
