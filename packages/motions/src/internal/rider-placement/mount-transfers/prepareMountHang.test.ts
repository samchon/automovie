import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieArchetypeHorse } from "@automovie/archetypes";
import { AutoMovieCoreFilmTolerance, AutoMovieCorePhysics } from "@automovie/core";
import { AutoMovieHumanCanonicalBody } from "@automovie/human";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionError,
  IAutoMovieHumanCanonicalBody,
  IAutoMovieHumanParameters,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanObject,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanSeated,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBox,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixture } from "../../test/human/fixtures/humanFixture";
import { requireMotionValue } from "../../test/motions/requireMotionValue";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { MOTION_HUMAN_PEOPLE } from "../../test/people/MOTION_HUMAN_PEOPLE";
import { AutoMovieMotionHumanBody } from "../../../primitives/human/body/AutoMovieMotionHumanBody";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { handover } from "../../action-placement/prepare-pace-human-motion/handover";
import { results } from "../../action-placement/prepare-pace-human-motion/results";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";
import { prepareHumanColliderPlacement } from "../../collider-placement/prepareHumanColliderPlacement";
import { prepareStandPosture } from "../../locomotion/prepareStandPosture";
import { prepareSocket as seatedPrepareSocket } from "../../seated-placement/seated/prepareSocket";
import { prepareHumanTrunkPosePelvisPitch } from "../../trunk-posture/prepareHumanTrunkPosePelvisPitch";
import { BACKS } from "../../vehicle-transfers/sit-place/BACKS";
import { HUMAN_MOUNT_HOP } from "./HUMAN_MOUNT_HOP";
import type { IHumanMountOnFrameFrame } from "./IHumanMountOnFrameFrame";
import type { IPrepareMountHangResult } from "./IPrepareMountHangResult";
import type { IPrepareMountMaterialSeatContext } from "./IPrepareMountMaterialSeatContext";
import type { MountContext } from "./MountContext";
import { prepareHumanMountOnFrame } from "./prepareHumanMountOnFrame";
import { mountFootrestError } from "./mountFootrestError";
import { prepareMountHang } from "./prepareMountHang";
import { prepareMountMaterialSeatContext } from "./prepareMountMaterialSeatContext";
import { requireArchetypeFixture } from "../../test/requireArchetypeFixture";

/**
 * Synthetic ~1.70 m female rider parameters built from the `f-average`
 * population baseline with synthetic body and foot proportions to exercise
 * straddled stirrup leather sizing.
 */
const SYNTHETIC_STRADDLE_RIDER_PARAMS: IAutoMovieHumanParameters = {
  ...MOTION_HUMAN_PEOPLE["f-average"].params,
  body: {
    anatomy: {
      sex: "female",
      stature: 1700,
      chestCircumference: 860,
      underbustCircumference: 760,
      backNeckToWaist: 375,
      acrossBackShoulderWidth: 395,
      waistCircumference: 680,
      hipCircumference: 990,
      highHipCircumference: 860,
      inseam: 745,
      kneeCircumference: 335,
      calfCircumference: 345,
      calfHeight: 345,
      ankleCircumference: 205,
    },
  },
  extremities: {
    ...MOTION_HUMAN_PEOPLE["f-average"].params.extremities,
    feet: {
      left: { footLength: 245, footBreadth: 90, ankleHeight: 60 },
      right: { footLength: 245, footBreadth: 90, ankleHeight: 60 },
    },
  },
};

function hangOnStockHorse(
  body: IAutoMovieMotionHumanBody,
  withoutTreads: boolean = false,
  obstructSwing: boolean = false,
  placementPass?: ReturnType<typeof handover>,
  removeAfterHanging: boolean = false,
): IPrepareMountHangResult {
  const horse: Extract<ReturnType<typeof AutoMovieArchetypeHorse.create>, { success: true }>["value"] =
    requireArchetypeFixture(AutoMovieArchetypeHorse.create({}));
  const placement: IAutoMovieMotionHumanObject.IPlacement = {
    at: { x: 0, y: 0, z: 0 },
    yaw: 90,
  };
  const prop: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "horse",
    horse,
    placement,
  );
  const seat: IAutoMovieMotionHumanSeated.ISeat =
    requireMotionValue(AutoMovieMotionHumanObject.prepareSeat(horse, undefined, "horse"))(
      placement,
    );
  const propReader: IAutoMovieMotionHumanPropReader = {
    prop,
    frame: (): IAutoMovieRigidTransform => prop.frame,
    snapshot: (): IAutoMovieMotionHumanPropReader.ISnapshot => ({
      frame: prop.frame,
      posed: {
        affordances: prop.affordances ?? [],
        shapes: prop.shapes ?? [],
      },
    }),
    state: (): Readonly<Record<string, number>> => ({}),
  };
  const context: MountContext = {
    body,
    offset: 0,
    prop: (): IAutoMovieMotionHumanPropReader => propReader,
  };
  const standing: IAutoMovieMotionHumanPosture = prepareStandPosture(body)(
    { x: 0, y: 0, z: -0.6 },
    90,
  );
  const start: IAutoMovieVector3 = seatedPrepareSocket(body)(standing);
  const pelvisPitch: ReturnType<typeof prepareHumanTrunkPosePelvisPitch> =
    prepareHumanTrunkPosePelvisPitch();
  const final: typeof BACKS.upright = BACKS.upright;
  function finalFrame(): IHumanMountOnFrameFrame {
    return {
      root: standing.root,
      yaw: 90,
      pitch: pelvisPitch(final.pitch) + (seat.pitch ?? 0),
      roll: seat.roll ?? 0,
      joints:
        final.joints.hips === undefined ? {} : { hips: final.joints.hips },
    };
  }
  const bound: ReturnType<typeof prepareMountMaterialSeatContext> = prepareMountMaterialSeatContext(context, seat, finalFrame);
  assert.ok(bound.success);
  const material: IPrepareMountMaterialSeatContext | undefined = bound.value;
  assert.ok(material !== undefined, "material seat context binds stock horse");
  const nominal: (t: number) => IHumanMountOnFrameFrame =
    prepareHumanMountOnFrame({
      body,
      seat,
      start,
      goal: material.goal,
      climb: 2,
      hop: HUMAN_MOUNT_HOP * body.measure.thigh,
      yaw: 90,
      turn: 0,
      final,
    });
  const end: IHumanMountOnFrameFrame = nominal(2);
  let paired: number = 0;
  const result: IPrepareMountHangResult = prepareMountHang(
    body,
    withoutTreads ? { ...material, affordances: [], shapes: [] } : material,
    end,
    (state: Readonly<Record<string, number>>): ReturnType<typeof prepareMountMaterialSeatContext> => {
      // Both swings are named for the initial sizing, the right foot's
      // parked trial and the final material read on this stock mount.
      if (removeAfterHanging && state.leftStirrupSwing !== undefined &&
          state.rightStirrupSwing !== undefined && ++paired === 3)
        return { success: true, value: { ...material, shapes: [] } };
      if (obstructSwing) {
        // Keep the opening plumb measurement. With no tread at rest, each
        // side must then inspect the material between rest and full swing.
        const swing: IAutoMovieAffordance | undefined = material.affordances.find(
          (a: IAutoMovieAffordance): boolean => a.id === "leftStirrupSwing",
        );
        assert.ok(swing?.travel);
        const travel: number | undefined = state[swing.id];
        if (travel === 0 && state.rightStirrupSwing === undefined)
          return { success: true, value: { ...material, shapes: [] } };
        if (travel === swing.travel / 2) {
          const error: IAutoMovieMotionError = mountFootrestError(material, "unreadable swing", "left");
          return {
            success: false, value: null, errors: [error],
            warnings: [{ ...error, severity: "warning", reason: "inspect the hinge" }],
          };
        }
      }
      return prepareMountMaterialSeatContext(context, seat, finalFrame, state);
    },
    placementPass,
  );
  if (result.success) {
    const hung: IPrepareMountMaterialSeatContext | undefined = requireMotionValue(
      prepareMountMaterialSeatContext(context, seat, finalFrame, result.value.state),
    );
    assert.ok(hung);
    const bones: IAutoMovieResolvedBones = preparePoseBones(body, [
      "hips", "leftUpperLeg", "rightUpperLeg", "leftLowerLeg", "rightLowerLeg",
      "leftFoot", "rightFoot", "leftToes", "rightToes",
    ])(prepareResolveHumanPosture(body)(result.value.key.posture).pose);
    const parts: readonly IAutoMovieMotionHumanColliders.IPlaced[] =
      prepareHumanColliderPlacement(body)(bones);
    // Measure the displayed rider against the actual saddle and both irons.
    // The fit's auxiliary bearing plates are absent from the posed horse.
    for (const [id, side] of [
      ["saddle", "hips"], ["stirrup-left", "left"], ["stirrup-right", "right"],
    ] as const) {
      const deck: IAutoMoviePhysicalShapeBox | undefined = hung.shapes.find(
        (shape: IAutoMoviePhysicalShape): shape is IAutoMoviePhysicalShapeBox =>
          shape.id === id && shape.kind === "box",
      );
      assert.ok(deck);
      let gap: number = Infinity;
      for (const part of parts)
        for (const shape of part.shapes) {
          const distance: number = AutoMovieCorePhysics.prepareShapePairContact(
            shape, deck,
          )(part.pose, hung.frame).distance;
          assert.ok(distance >= -AutoMovieCoreFilmTolerance.RIGID, `${part.bone} into ${id}: ${distance} m`);
          if (side === "hips" ? part.bone === "hips" : part.bone === `${side}Foot` || part.bone === `${side}Toes`)
            gap = Math.min(gap, distance);
        }
      assert.ok(gap <= AutoMovieCoreFilmTolerance.SITE, `${id} gap: ${gap} m`);
    }
  }
  return result;
}

describe("prepareMountHang", (): void => {
  test("a previously admitted pair of parked irons needs no new foot search on unchanged material", async (): Promise<void> => {
    const source: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    let searches: number = 0;
    const sockets: typeof source.surfaces.sockets = source.surfaces.sockets;
    const body: IAutoMovieMotionHumanBody = {
      ...source,
      surfaces: {
        ...source.surfaces,
        sockets: {
          ...sockets,
          get ballLeft(): typeof sockets.ballLeft {
            ++searches;
            return sockets.ballLeft;
          },
          get ballRight(): typeof sockets.ballRight {
            ++searches;
            return sockets.ballRight;
          },
        },
      },
    };
    const trial: ReturnType<typeof handover> = handover(undefined);
    const first: IPrepareMountHangResult = hangOnStockHorse(body, false, false, trial);
    assert.ok(first.success);
    assert.ok(searches > 0);
    searches = 0;
    const placed: ReturnType<typeof handover> = handover(results(trial));
    const repeated: IPrepareMountHangResult = hangOnStockHorse(body, false, false, placed);
    assert.ok(repeated.success);
    assert.equal(searches, 0);
    const removed: IPrepareMountHangResult = hangOnStockHorse(body, false, false, handover(results(placed)), true);
    assert.ok(!removed.success);
    assert.deepEqual(removed.errors.map(({ path }) => path), ["footrests.left", "footrests.right"]);
  });

  test("refuses both parked footholds when the final material loses the irons", async (): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const result: IPrepareMountHangResult = hangOnStockHorse(body, false, false, undefined, true);
    assert.ok(!result.success);
    assert.deepEqual(result.errors.map(({ path }) => path), ["footrests.left", "footrests.right"]);
  });

  test("passes a fitted key to the same placement and refuses missing metal on a later read", async (): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("f-small");
    const trial: ReturnType<typeof handover> = handover(undefined);
    const first: IPrepareMountHangResult = hangOnStockHorse(body, false, false, trial);
    assert.ok(first.success);
    const placed: ReturnType<typeof handover> = handover(results(trial));
    const second: IPrepareMountHangResult = hangOnStockHorse(body, false, false, placed);
    assert.ok(second.success);
    assert.ok(second.value.key === first.value.key, "the second placement repeated the fit");
    const removed: IPrepareMountHangResult = hangOnStockHorse(
      body, true, false, handover(results(placed)),
    );
    assert.ok(!removed.success);
    assert.deepEqual(removed.errors.map(({ path }) => path), ["footrests.left", "footrests.right"]);
  });

  test("reports the hinge finding and advice when an intermediate swing cannot be observed", async (): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const result: IPrepareMountHangResult = hangOnStockHorse(body, false, true);
    assert.ok(!result.success);
    assert.equal(result.value, null);
    assert.deepEqual(result.errors.map((error: IAutoMovieMotionError): string => error.reason), ["unreadable swing"]);
    assert.deepEqual(result.warnings?.map((warning: IAutoMovieMotionError): string => warning.reason), ["inspect the hinge"]);
    assert.ok(result.errors[0]!.location?.point !== undefined);
  });

  test("reports both material tread failures with their own world witnesses", async (): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const result: IPrepareMountHangResult = hangOnStockHorse(body, true);
    assert.ok(!result.success);
    assert.deepEqual(result.errors.map(({ path }) => path), [
      "footrests.left",
      "footrests.right",
    ]);
    assert.ok(result.errors.every(({ location }) => location?.point !== undefined));
    assert.notDeepEqual(result.errors[0]!.location!.point, result.errors[1]!.location!.point);
  });

  test("admits the stock standing horse mount for a synthetic 1.70 m female rider with straddled leather sizing", (): void => {
    const canonical: IAutoMovieHumanCanonicalBody.IBody =
      AutoMovieHumanCanonicalBody.prepare(SYNTHETIC_STRADDLE_RIDER_PARAMS, {
        mass: 63,
        id: "synthetic-straddle-rider",
      });
    const body: IAutoMovieMotionHumanBody = AutoMovieMotionHumanBody.create(
      canonical.skeleton,
      canonical.profile,
    );
    const result: IPrepareMountHangResult = hangOnStockHorse(body);
    assert.ok(result.success && result.value !== null, result.success ? "admitted" : result.errors.map(({ reason }) => reason).join(", "));
    assert.equal(result.value.leathers.left.length, 1);
    assert.equal(result.value.leathers.right.length, 1);
    const leftLeather: number =
      result.value.state[result.value.leathers.left[0]!]!;
    const rightLeather: number =
      result.value.state[result.value.leathers.right[0]!]!;
    assert.ok(
      Math.abs(leftLeather - rightLeather) <= 1e-6,
      `symmetric leathers: ${leftLeather} vs ${rightLeather}`,
    );
    assert.ok(
      leftLeather <= 0.01,
      `straddled synthetic rider leather does not over-lengthen below default drop: ${leftLeather}`,
    );
    assert.equal(result.value.key.feet.left.planted, true);
    assert.equal(result.value.key.feet.right.planted, true);
  });

  for (const name of humanFixture.NAMES)
    test(`retains the saddle and both stirrups for the canonical ${name} rider`, async (): Promise<void> => {
      const body: IAutoMovieMotionHumanBody = await humanFixtureBody(name);
      const result: IPrepareMountHangResult = hangOnStockHorse(body);
      assert.ok(
        result.success && result.value !== null,
        `${name}: ${result.success ? "admitted" : result.errors.map(({ reason }) => reason).join(", ")}`,
      );
      assert.equal(result.value.key.feet.left.planted, true, `${name} left`);
      assert.equal(result.value.key.feet.right.planted, true, `${name} right`);
    });
});
