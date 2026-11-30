import { AutoMovieArchetypeStageJacket } from "@automovie/archetypes";
import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanWardrobe,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanObject } from "@automovie/motions";
import { strict as assert } from "node:assert";

import { wardrobeCollar } from "../../../../../packages/motions/src/dressing/internal/wardrobeCollar";
import { wardrobeHands } from "../../../../../packages/motions/src/dressing/internal/wardrobeHands";
import { wardrobeSleeve } from "../../../../../packages/motions/src/dressing/internal/wardrobeSleeve";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";

/**
 * Time the hand crossing a tilted stage jacket's opening in both directions.
 * The outlet is moved across the channel by 4% of its depth, within the fit's
 * alignment tolerance. Its Euclidean distance is therefore longer than its
 * depth normal to the opening.
 *
 * @evidence contracts/development/testing.md#behavioral-verification The sleeve fit supplies the endpoints and time sampled on the exact path used during the act.
 * @evidence contracts/development/testing.md#independent-expectations The authored mouth and jacket up vector define the plane independently of the computed crossing and outlet.
 */
export async function test_motions_dressing_wardrobe_sleeve(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const jacket: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "jacket",
    AutoMovieArchetypeStageJacket.create(),
    { at: { x: 0, y: 0, z: 0 }, yaw: 0 },
  );
  const contacts = jacket.affordances;
  assert(contacts);
  const aperture = contacts.find((site) => site.id === "rightSleeveOpening");
  assert(aperture);
  const skewed: IAutoMovieMotionHumanProp = {
    ...jacket,
    affordances: contacts.map((site) =>
      site.id !== "rightSleeveExit"
        ? site
        : {
            ...site,
            frame: {
              ...site.frame,
              translation: {
                ...site.frame.translation,
                x: site.frame.translation.x - 0.04 * site.frame.translation.y,
              },
            },
          },
    ),
  };
  const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanWardrobe> =
    motionActionContext(
      body,
      { kind: "sleeveIn", prop: jacket.subject, side: "right" },
      {
        at: { x: 0.35, y: 0, z: -0.28 },
        yaw: 31,
        props: [skewed],
      },
    );
  const collar: IAutoMovieRigidTransform = wardrobeCollar(context);
  const model: IAutoMovieRigidTransform = {
    position: collar.position,
    rotation: AutoMovieEngineQuaternion.multiply(
      collar.rotation,
      AutoMovieEngineQuaternion.fromAxisAngle({ x: 1, y: 0, z: 0 }, 10),
    ),
  };
  const sleeve: wardrobeSleeve.ISleeve = wardrobeSleeve(
    context,
    context.prop(jacket.subject),
    model,
    "right",
  );
  const opening: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    model.position,
    AutoMovieEngineQuaternion.rotateVector(
      model.rotation,
      aperture.frame.translation,
    ),
  );
  const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    model.rotation,
    { x: 0, y: 1, z: 0 },
  );
  function signed(frame: IAutoMovieRigidTransform): number {
    return AutoMovieEngineVector3.dot(
      normal,
      AutoMovieEngineVector3.subtract(frame.position, opening),
    );
  }

  const enter = wardrobeHands.preparePath(sleeve.before, sleeve.after);
  const leave = wardrobeHands.preparePath(sleeve.after, sleeve.before);
  assert(signed(sleeve.before) > 0 && signed(sleeve.after) < 0);
  assert(nclose(signed(enter(sleeve.passage)), 0, 1e-12));
  assert(nclose(signed(leave(1 - sleeve.passage)), 0, 1e-12));
}
