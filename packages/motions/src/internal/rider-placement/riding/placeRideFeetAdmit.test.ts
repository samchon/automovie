import { nclose, vclose } from "@automovie/config";
import { AutoMovieCoreBoneIndex, AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanRide,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { handover } from "../../action-placement/prepare-pace-human-motion/handover";
import { results } from "../../action-placement/prepare-pace-human-motion/results";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import type { IPlaceRideFeetRideFoot } from "./IPlaceRideFeetRideFoot";
import type { IRideFootSample } from "./IRideFootSample";
import { prepareHumanRideSeatedRide } from "./humanRideRide-operations/prepareHumanRideSeatedRide";
import { placeRideFeetAdmit } from "./placeRideFeetAdmit";
import { enteringBall } from "./placeRideFeetSupports-operations/enteringBall";
import { prepareRideFootFrames } from "./prepareRideFootFrames";

const normal: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

describe("prepareHumanRideSeatedRide", () => {
  test("shares only the certified stationary tail across out-of-order ride reads", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRide.IParams> =
      motionActionContext(body, { on: "deck", duration: 2 }, {
        offset: 2,
        base: { kind: "seated" },
      });
    const rotation = AutoMovieCoreQuaternion.identity();
    for (const stationary of [true, false]) {
      let frames: number = 0;
      const support: IAutoMovieMotionHumanPropReader = {
        prop: {
          subject: "deck",
          frame: { position: { x: 0, y: 0, z: 0 }, rotation },
          points: {},
        },
        frame(t: number): IAutoMovieRigidTransform {
          ++frames;
          const z: number = stationary ? Math.min(0.6, t - 2) : t - 2;
          return { position: { x: 0, y: 0, z }, rotation };
        },
        restsThrough: (end, from) => stationary && end === 4 && from === 2.6,
      };
      const plan: ReturnType<typeof prepareHumanRideSeatedRide> =
        prepareHumanRideSeatedRide({ ...context, settled: true, prop: () => support });
      assert.ok(plan.success);
      const prepared: number = frames;
      for (const t of [2, 0.6, 1.4, 2]) {
        const z: number = stationary ? 0.6 : t;
        assert.ok(nclose(plan.value.postureWithFrame(t).frame.position.z, z, 1e-12));
        assert.ok(nclose(plan.value.posture(t).root.z, context.entry.posture.root.z + z, 1e-12));
      }
      if (stationary) assert.equal(frames, prepared);
      assert.ok(nclose(plan.value.postureWithFrame(0.25).frame.position.z, 0.25, 1e-12));
      assert.ok(frames > prepared);
    }
  });
});

describe("placeRideFeetAdmit", () => {
  test("reuses only unchanged leg fits and still refuses the first moved plate", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRide.IParams> =
      motionActionContext(body, { on: "deck", duration: 0.125 }, { offset: 2 });
    const sides = ["left", "right"] as const;
    const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(context.entry.pose);
    const points = { left: enteringBall(context, "left"), right: enteringBall(context, "right") };
    const posture: IAutoMovieMotionHumanPosture = { ...context.entry.posture, limbs: {} };
    const feet: IPlaceRideFeetRideFoot[] = sides.map((side) => {
      const foot = bones[AutoMovieCoreBoneIndex[`${side}Foot`]]!;
      const contact = body.surfaces.sockets[side === "left" ? "ballLeft" : "ballRight"].point;
      posture.limbs[`${side}Leg`] = {
        point: { ...foot.worldPosition },
        rotation: foot.worldRotation,
        bend: bones[AutoMovieCoreBoneIndex[`${side}LowerLeg`]]!.worldPosition,
        contact,
        planted: true,
      };
      return {
        side, contact, id: side,
        at: () => assert.fail("the plate belongs to the same observation"),
      };
    });
    let maps: number = 0;
    const observed: IAutoMovieMotionHumanBody = {
      ...body,
      poseResolution: {
        ...body.poseResolution,
        prepareBones(requested) {
          const demand = body.poseResolution.prepareBones(requested);
          if (requested.length !== 2 || !requested.includes("leftFoot") ||
              !requested.includes("rightFoot")) return demand;
          return {
            ...demand,
            map(pose) {
              ++maps;
              return demand.map(pose);
            },
          };
        },
      },
    };
    const placement = handover(undefined, undefined, true);
    const times: number[] = [];
    const read = (t: number): IRideFootSample => {
      times.push(t);
      return { posture, film: context.offset + t, ...points };
    };
    const placed = placeRideFeetAdmit({ ...context, body: observed, handover: placement }, feet, read, 0);
    assert.ok(placed.success);
    assert.equal(maps, 4);
    times.length = 0;
    const bend = posture.limbs.leftLeg!.bend;
    const settle = (t: number): IRideFootSample => {
      // Reuse the same mutable posture. Only one sample changes a leg.
      posture.limbs.leftLeg!.bend = t === 1 / 24 ? { ...bend, z: bend.z + 0.02 } : bend;
      const sample: IRideFootSample = read(t);
      return t < 2 / 24 ? sample : {
        ...sample, right: { ...points.right, x: points.right.x + 0.02 },
      };
    };
    const settled = placeRideFeetAdmit({
      ...context, body: observed, settled: true, handover: handover(results(placement)),
    }, feet, settle, 0);
    assert.equal(settled.success, false);
    assert.deepEqual(times, [0, 1 / 24, 2 / 24]);
    assert.equal(settled.errors[0]!.value, "right");
    assert.equal(maps, 5);
    const direct = placeRideFeetAdmit(context, feet, settle, 0);
    assert.deepEqual(settled, direct);
    assert.equal(placement.fixed?.rideFeet, undefined);

    // A second placement can be replayed in any order. Time and getters
    // still matter even if the returned values happen to agree.
    const sockets = ["leftFoot", "rightFoot"] as const;
    const replay = handover(undefined, undefined, true);
    const writer = prepareRideFootFrames({ body: observed, handover: replay }, sockets);
    const positions = [0, 1, 2].map((index) => {
      posture.root = { ...posture.root, x: index / 100 };
      return writer.read(index, 2 + index / 24, posture);
    });
    writer.admit();
    const reader = prepareRideFootFrames({
      body: observed, handover: handover(results(replay)),
    }, sockets);
    const written: number = maps;
    for (const index of [2, 0, 1, 2, 0]) {
      posture.root = { ...posture.root, x: index / 100 };
      assert.deepEqual(reader.read(index, 2 + index / 24, posture), positions[index]);
    }
    assert.equal(maps, written);
    // An independent arm still goes through direct joint admission.
    const damaged: IAutoMovieMotionHumanPosture = { ...posture, joints: { ...posture.joints } };
    Reflect.set(damaged.joints, "leftThumbDistal", null);
    assert.throws(() => reader.read(0, 2, damaged), TypeError);
    assert.deepEqual(reader.read(0, 3, posture), positions[0]);
    assert.equal(maps, written + 1);
    const left = posture.limbs.leftLeg!;
    let reads: number = 0;
    posture.limbs.leftLeg = {
      ...left,
      get point() {
        ++reads;
        return left.point;
      },
    };
    assert.deepEqual(reader.read(0, 2, posture), positions[0]);
    const replayed: number = reads;
    reads = 0;
    assert.deepEqual(prepareRideFootFrames(context, sockets).read(0, 2, posture), positions[0]);
    assert.ok(reads > 0);
    assert.equal(reads, replayed);
    assert.equal(maps, written + 2);
  });

  test("reads each acquired point once per 24 Hz sample and shares the rigid fallback", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const posture: IAutoMovieMotionHumanPosture = {
      root: { x: 0, y: 0, z: 0 },
      yaw: 0,
      pitch: 0,
      roll: 0,
      joints: {
        leftUpperLeg: [90, 0, 0],
        leftLowerLeg: [90, 0, 0],
        rightUpperLeg: [90, 0, 0],
        rightLowerLeg: [90, 0, 0],
      },
      limbs: {},
    };
    const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRide.IParams> =
      motionActionContext(body, {
        on: "deck",
        duration: 0.725,
        placeFeet: true,
        feet: { left: "left", right: "right" },
      }, { offset: 2, posture, base: { kind: "seated" } });
    const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(context.entry.pose);
    const points: Record<AutoMovieHumanSide, IAutoMovieMotionHumanProp.IPointsEntry> = {
      left: { point: enteringBall(context, "left"), normal },
      right: { point: enteringBall(context, "right"), normal },
    };
    const sides = ["left", "right"] as const;
    for (const side of sides) {
      const foot = context.entry.feet[side];
      posture.limbs[`${side}Leg`] = {
        point: foot.ankle,
        rotation: foot.rotation,
        bend: bones[AutoMovieCoreBoneIndex[`${side}LowerLeg`]]!.worldPosition,
      };
    }
    let frames: number = 0;
    let states: number = 0;
    const times: Record<string, number[]> = { left: [], right: [] };
    const rotation = AutoMovieCoreQuaternion.identity();
    const support: IAutoMovieMotionHumanPropReader = {
      prop: {
        subject: "deck",
        frame: { position: posture.root, rotation },
        points,
        affordances: sides.map((id): IAutoMovieAffordance => ({
          id,
          kind: "surface",
          extent: null,
          frame: { translation: points[id].point, rotation, scale: { x: 1, y: 1, z: 1 } },
        })),
        point: (id: string) => (t, state) => {
          times[id]!.push(t);
          if (id === "right") return undefined;
          const point: IAutoMovieVector3 = points.left.point;
          return { point: { ...point, z: point.z + state.travel! }, normal };
        },
      },
      frame(t: number): IAutoMovieRigidTransform {
        ++frames;
        return { position: { x: 0, y: 0, z: t - 2 }, rotation };
      },
      state(t: number): Readonly<Record<string, number>> {
        ++states;
        return { travel: t - 2 };
      },
    };
    const plan: ReturnType<typeof prepareHumanRideSeatedRide> =
      prepareHumanRideSeatedRide({ ...context, prop: () => support });
    assert.ok(plan.success);
    // From 0.6 through 0.725 s, three intervals and both endpoints.
    for (const side of sides) {
      assert.equal(times[side]!.length, 4);
      times[side]!.forEach((film, index) =>
        assert.ok(nclose(film, 2.6 + index / 24, 1e-12)),
      );
    }
    assert.equal(frames, 5); // Includes the entry frame.
    assert.equal(states, 4);
    for (const t of [0.725, 0, 0.6, 0.725]) {
      const pose: IAutoMovieMotionHumanPosture = plan.value.posture(t);
      assert.ok(nclose(pose.root.z, t, 1e-12));
    }
    assert.equal(states, 7); // At zero weight neither foot reads its site.
    assert.equal(frames, 9);
  });

  test("reads a missing or differently timed target and reports the first miss", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("f-small");
    const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRide.IParams> =
      motionActionContext(body, { on: "deck", duration: 1 }, { offset: 2 });
    const point: IAutoMovieVector3 = enteringBall(context, "right");
    let reads: number = 0;
    const foot: IPlaceRideFeetRideFoot = {
      side: "right",
      id: "tread",
      contact: body.surfaces.sockets.ballRight.point,
      at(t: number): IAutoMovieMotionHumanProp.IPlacedPoint {
        ++reads;
        return { point: { ...point, y: point.y + (t > 2.5 ? 0.01 : 0) }, normal };
      },
    };
    const read = (t: number): IRideFootSample => ({
      posture: context.entry.posture,
      film: t === 0.5 ? 2.5 : 2 + t + 1e-12,
      left: undefined,
      right: t === 0.5 ? undefined : point,
    });
    const result: ReturnType<typeof placeRideFeetAdmit> =
      placeRideFeetAdmit(context, [foot], read, 0.5);
    assert.equal(result.success, false);
    assert.equal(reads, 2);
    const error = result.errors[0]!;
    assert.equal(error.value, "tread");
    assert.ok(nclose(error.location!.filmTime!, 2.5 + 1 / 24, 1e-12));
    assert.ok(vclose(error.location!.point!, point, 1e-9));
  });
});
