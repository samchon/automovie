import assert from "node:assert/strict";
import { vclose } from "@automovie/config";
import { describe, test } from "vitest";
import { AutoMovieArchetypeCar } from "@automovie/archetypes";
import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanObject,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanSeated,
  IAutoMovieMotionHumanTravelCar,
  IAutoMovieMotionObstacleAperture,
  IAutoMoviePose,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPerformance,
} from "../../index";
import { readHumanActionPlan } from "../action-preparation/readHumanActionPlan";
import { prepareHumanPlan } from "../action-preparation/prepareHumanPlan";
import { prepareHumanArmAnglesAngles } from "../arm-placement/prepareHumanArmAnglesAngles";
import type { IProblem } from "../arm-trajectory/human-arm-trajectory/IProblem";
import { prepareHumanArmTrajectoryContext } from "../arm-trajectory/prepareHumanArmTrajectoryContext";
import { readHumanArmRestInside } from "../arm-trajectory/solver/readHumanArmRestInside";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { motionActionContext } from "../test/motions/motionActionContext";
import { humanTravelCarGetIn } from "./humanTravelCarGetIn";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { assertDeepClose } from "../test/motions/assertDeepClose";
import { requireArchetypeFixture } from "../test/requireArchetypeFixture";
import { noHumanMotionValue } from "../human-refusal-diagnostics/noHumanMotionValue";

/** Prepare the car-entry plan for playback on the plan's own clock. */
function getIn(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanTravelCar.IParams>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
  const planned: ReturnType<typeof humanTravelCarGetIn.plan> = humanTravelCarGetIn.plan(context);
  const plan: typeof planned.value = planned.value;
  if (plan === null) return noHumanMotionValue(planned);
  const value: IAutoMovieMotionHumanPrepared = {
    ...prepareHumanPlan(requireMotionValue(readHumanActionPlan(plan, context))),
    end: plan.end,
    interrupts: {},
    yields: humanTravelCarGetIn.yields ?? [],
    ...(plan.contact === undefined ? {} : { decisive: plan.contact }),
  };
  return { ...planned, value };
}

/**
 * A car entry ducks within the trunk's and neck's range, and the reaching hand
 * goes on from the bowed trunk without a jump.
 *
 * Scenarios:
 *
 * 1. The average man gets in by the stock sedan's 1.034 m driver opening, which a
 *    duck of the spine alone by 60 degrees cannot clear (it needs at least
 *    1.116 m), and is refused at a 0.30 m opening, the feasible height reported
 *    between the two.
 * 2. At a 1.12 m opening, where the duck has begun as the inner hand leaves for
 *    the wheel, that hand moves less than 2 m/s over every 1/96 s step within
 *    50 ms of the reach's key (`leadIn`); pinned there at once, it jumped 145
 *    mm in one step.
 */
describe("humanTravelCarGetIn", () => {
  test.each(["f-average", "m-average"] as const)("leaves the steering arm clear at the fixed start of a seated ride (%s)", async (fixture) => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody(fixture);
    const car = requireArchetypeFixture(AutoMovieArchetypeCar.create({ kind: "sedan" }));
    const placement: IAutoMovieMotionHumanObject.IPlacement = {
      at: { x: 0, y: 0, z: 0 },
      yaw: 0,
    };
    const seat: IAutoMovieMotionHumanSeated.ISeat =
      requireMotionValue(AutoMovieMotionHumanObject.prepareSeat(car, "driverSeat"))(placement);
    const through: IAutoMovieMotionObstacleAperture =
      AutoMovieMotionHumanObject.prepareApertures(car)(placement).find(
        (opening) => opening.id === "driverAperture",
      )!;
    const entry: IAutoMovieMotionHumanActionPlan = requireMotionValue(
      humanTravelCarGetIn.plan(motionActionContext(body, { seat, through }, {
        at: { x: 0.75, y: 0, z: -0.2 },
        yaw: 90,
      })),
    );
    const grip = entry.contacts.find((contact) =>
      contact.part === "rightHand" && contact.kind === "grip" && contact.end === 1,
    );
    assert.ok(grip);
    const pose: IAutoMoviePose = prepareResolveHumanPosture(body)(
      entry.posture(entry.end),
    ).pose;
    const problem: IProblem = {
      body,
      times: [0],
      bases: [{ pose, others: [] }],
      arms: [{
        side: "right",
        rest: prepareHumanArmAnglesAngles("right")(pose),
        sites: [undefined],
      }],
      ratio: () => 0,
    };
    const model = prepareHumanArmTrajectoryContext(body, ["right"]);
    const atRest = model(problem);
    assert.equal(readHumanArmRestInside(atRest, problem), undefined);
    const resolve = prepareResolveHumanPosture(body);
    const bones = preparePoseBones(body, ["rightHand", "head"]);
    const selected = entry.preparePosture!(["root", "trunk", "head", "rightArm"]);
    const seated: number = entry.events.find((event) => event.name === "seated")!.time;
    const middle: number = (seated + entry.end) / 2;
    const expected = bones(resolve(entry.posture(middle)).pose);
    const first: number = grip.start * entry.end;
    assert.ok(first < seated);
    const arm = prepareHumanArmAnglesAngles("right");
    for (const time of [entry.end, middle, seated, (first + seated) / 2, first, middle]) {
      const shown: IAutoMoviePose = resolve(entry.posture(time)).pose;
      const frame: IProblem = {
        ...problem,
        times: [time],
        bases: [{ pose: shown, others: [] }],
        arms: [{ side: "right", rest: arm(shown), sites: [undefined] }],
      };
      assert.equal(readHumanArmRestInside(model(frame), frame), undefined);
      const direct = time === middle ? expected : bones(shown);
      const partial = bones(resolve(selected(time)).pose);
      for (const index of [AutoMovieCoreBoneIndex.rightHand, AutoMovieCoreBoneIndex.head])
        assert.ok(vclose(partial[index]!.worldPosition, direct[index]!.worldPosition, 1e-9));
    }
  });

  test("ducks through the stock opening and leaves the reach key without a hand jump", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const model: Extract<ReturnType<typeof AutoMovieArchetypeCar.create>, { success: true }>["value"] =
      requireArchetypeFixture(AutoMovieArchetypeCar.create({ kind: "sedan" }));
    const placement: IAutoMovieMotionHumanObject.IPlacement = {
      at: { x: 0, y: 0, z: 0 },
      yaw: 0,
    };
    const seat: IAutoMovieMotionHumanSeated.ISeat =
      requireMotionValue(AutoMovieMotionHumanObject.prepareSeat(model, "driverSeat"))(placement);
    const door: IAutoMovieMotionObstacleAperture =
      AutoMovieMotionHumanObject.prepareApertures(model)(placement).find(
        (opening: IAutoMovieMotionObstacleAperture): boolean =>
          opening.id === "driverAperture",
      )!;
    assertDeepClose(door.height, 1.034, "the stock driver opening");
    // The driver beside the open door, as the stock car trip stands it.
    function enter(height: number): AutoMovieMotionHumanPerformance {
      return new AutoMovieMotionHumanPerformance({
        seed: "car-duck",
        performers: [
          {
            subject: "drv",
            body,
            at: { x: 0.75, y: 0, z: -0.2 },
            yaw: 90,
            proficiency: { type: "level", level: "elite" },
          },
        ],
        props: [AutoMovieMotionHumanObject.prop("car", model, placement)],
        composition: AutoMovieMotionHumanChain.subject("drv").play({
          name: "getIn",
          template: getIn,
          params: { seat, through: { ...door, height } },
          anchor: "in",
        }).node,
      });
    }

    assert.deepEqual(enter(door.height).errors, []);
    const refusal = enter(0.3).errors.find((error) => error.axis === "aperture");
    const feasible = refusal?.feasible;
    assert.ok(refusal?.axis === "aperture" &&
        feasible?.kind === "range" &&
        feasible.minimum !== null &&
        feasible.minimum > 0.3 &&
        feasible.minimum < door.height, "an opening below the full duck is refused with the height it needs");

    const performance: AutoMovieMotionHumanPerformance = enter(1.12);
    assert.deepEqual(performance.errors, []);
    const key: number = requireMotionValue(performance.time({ of: "in", event: "leadIn" }));
    const bonesAt = performance.preparePerformer("drv").prepareBones([
      "rightHand",
    ]);
    // The inner hand, away from the driver's door, reaches for the wheel.
    function hand(seconds: number): IAutoMovieVector3 {
      return bonesAt(seconds)[AutoMovieCoreBoneIndex.rightHand]!.worldPosition;
    }
    const step: number = 1 / 96;
    let fastest: number = 0;
    for (
      let seconds: number = key - 0.05;
      seconds < key + 0.05;
      seconds += step
    ) {
      const a: IAutoMovieVector3 = hand(seconds);
      const b: IAutoMovieVector3 = hand(seconds + step);
      fastest = Math.max(
        fastest,
        Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) / step,
      );
    }
    assert.ok(fastest < 2, "the reaching hand leaves the bowed trunk without a jump");
  });
});
