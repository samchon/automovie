import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanPutDown,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanCustody } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanHandling } from "../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import { ORIGIN } from "../reference-frames/ORIGIN";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { putDownTargetTranslation } from "./putDownTargetTranslation";

/** A pen goes into its wearer's pocket while the hips settle. Another
 * performer's pocket follows a world path that the same placement refuses. */
test("checks a worn aperture in the placing performer's frame", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const params: IAutoMovieMotionHumanPutDown.IParams = {
    prop: "pen", onto: { prop: "pocket", point: "slot" },
  };
  const context: IAutoMovieMotionHumanActionContext<typeof params> =
    motionActionContext(body, params);
  for (const subject of [context.subject, "other"]) {
    const receiver: IAutoMovieMotionHumanPropReader = {
      prop: {
        subject: "pocket", frame: ORIGIN, points: {},
        worn: { subject, bone: "hips", offset: ORIGIN },
        affordances: [{
          id: "slot", kind: "socket", extent: null,
          frame: {
            translation: ORIGIN.position, rotation: ORIGIN.rotation,
            scale: { x: 1, y: 1, z: 1 },
          },
        }],
      },
      frame: (t: number): IAutoMovieRigidTransform => ({
        position: { x: 0, y: 0.01 * t * (1 - t), z: 0 }, rotation: ORIGIN.rotation,
      }),
    };
    const result: ReturnType<typeof putDownTargetTranslation> = putDownTargetTranslation(
      { ...context, prop: (): IAutoMovieMotionHumanPropReader => receiver },
      1,
      ORIGIN.position,
    );
    assert.equal(result.success, subject === context.subject);
    if (result.success) assert.equal(result.value, undefined);
    else assert.equal(result.errors[0]!.axis, "onto");
    if (subject !== context.subject) continue;
    // A socket fixed in the world while the pocket moves slips relative
    // to its mount, even though its world path alone would look still.
    const slipping: IAutoMovieMotionHumanPropReader = {
      ...receiver,
      prop: {
        ...receiver.prop,
        point: (): (() => IAutoMovieMotionHumanProp.IPlacedPoint) =>
          (): IAutoMovieMotionHumanProp.IPlacedPoint => ({
            point: ORIGIN.position, normal: { x: 0, y: 1, z: 0 }, rotation: ORIGIN.rotation,
          }),
      },
    };
    const refused: ReturnType<typeof putDownTargetTranslation> = putDownTargetTranslation(
      { ...context, prop: (): IAutoMovieMotionHumanPropReader => slipping },
      1,
      ORIGIN.position,
    );
    assert.ok(!refused.success);
    assert.equal(refused.errors[0]!.axis, "onto");
  }
});

test("reports an absent held prop before fitting the placement wrist", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const params: IAutoMovieMotionHumanPutDown.IParams = { prop: "mug", to: ORIGIN.position };
  const result: ReturnType<typeof AutoMovieMotionHumanCustody.preparePutDown> =
    AutoMovieMotionHumanCustody.preparePutDown(motionActionContext(body, params, { offset: 4 }));
  assert.ok(!result.success);
  assert.equal(result.value, null);
  assert.equal(result.errors[0]!.value, "mug");
  assert.equal(result.errors[0]!.location?.filmTime, 4);
  const direct: ReturnType<typeof AutoMovieMotionHumanHandling.putDown> =
    AutoMovieMotionHumanHandling.putDown(motionActionContext(body, params, { offset: 4 }));
  assert.ok(!direct.success);
  assert.equal(direct.errors[0]!.value, "mug");
  assert.equal(direct.errors[0]!.location?.filmTime, 4);
  const playing: ReturnType<typeof AutoMovieMotionHumanHandling.putDownPlaying> =
    AutoMovieMotionHumanHandling.putDownPlaying(params);
  assert.equal(playing.template, AutoMovieMotionHumanHandling.putDown);
  assert.equal(playing.demands?.[0]?.prop, params.prop);
});

test("refuses a bound prop when the placing hand does not hold it", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const params: IAutoMovieMotionHumanPutDown.IParams = {
    prop: "tray", hand: "right", to: ORIGIN.position,
  };
  for (const holds of [{}, { left: "tray" }, { right: "cup" }]) {
    const context: IAutoMovieMotionHumanActionContext<typeof params> =
      motionActionContext(body, params, {
        offset: 3,
        holds,
        props: [{ subject: "tray", frame: ORIGIN, points: {} }],
      });
    const result: ReturnType<typeof AutoMovieMotionHumanCustody.preparePutDown> =
      AutoMovieMotionHumanCustody.preparePutDown(context);
    assert.ok(!result.success);
    assert.equal(result.errors[0]!.kind, "affordance");
    assert.equal(result.errors[0]!.axis, "prop");
    assert.equal(result.errors[0]!.location?.filmTime, 3);
  }
});

test("reports the missing parent before sampling a mounted receiver", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const prop: IAutoMovieMotionHumanProp = {
    subject: "shelf", frame: ORIGIN, points: {},
    mounted: { prop: "cart", point: "top", offset: ORIGIN },
  };
  const params: IAutoMovieMotionHumanPutDown.IParams = {
    prop: "mug", onto: { prop: prop.subject, point: "slot" },
  };
  const result: ReturnType<typeof putDownTargetTranslation> =
    putDownTargetTranslation(motionActionContext(body, params, { offset: 5, props: [prop] }), 1, undefined);
  assert.ok(!result.success);
  assert.equal(result.value, null);
  assert.equal(result.errors[0]!.value, "cart");
  assert.equal(result.errors[0]!.location?.filmTime, 5);
});
