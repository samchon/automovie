import { nclose, vclose } from "@automovie/config";
import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreKinematics,
  AutoMovieCoreVector3,
} from "@automovie/core";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanProp,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanFoot,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
} from "../../index";

import type { AutoMovieMotionHumanVehicleRiding } from "../../templates/carrier/AutoMovieMotionHumanVehicleRiding";
import { vehicleRiderFixture } from "../test/motions/fixtures/vehicleRiderFixture";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { readMotionFinding } from "../test/motions/readMotionFinding";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { vehicleRidingUnicycle } from "./vehicleRidingUnicycle";

describe("vehicleRidingUnicycle", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const fixture: vehicleRiderFixture.IFixture = vehicleRiderFixture.create(body, true);
  const seated: motionActionContext.IOptions = {
    posture: fixture.posture,
    props: fixture.props,
    base: { kind: "seated" },
    supports: [],
    offset: vehicleRiderFixture.OFFSET,
    seed: "vehicle-riding",
  };
  const unicycle: AutoMovieMotionHumanVehicleRiding.IUnicycle = {
    site: fixture.seat,
    duration: 2,
    share: 0,
    pedals: {
      left: vehicleRiderFixture.site("carrier", "leftPedal"),
      right: vehicleRiderFixture.site("carrier", "rightPedal"),
    },
  };

  // Exercise the same physical constraint directly and through the declared group.
  function direct(context: IAutoMovieMotionHumanActionContext): IAutoMovieMotionHumanPrepared {
    const phases: IAutoMovieMotionHumanPhases<"start" | "pedal" | "end"> =
      requireMotionValue(AutoMovieMotionHumanPhases.sequenceResult(context, {
        phases: [{ name: "pedal", length: unicycle.duration, fixed: true }],
      }));
    const base: IAutoMovieMotionHumanPreparedPart = requireMotionValue(
      AutoMovieMotionHumanBase.ride(context, {
        phases, posture: "seat", site: fixture.seat, share: 0,
      }),
    );
    const over: IAutoMovieMotionHumanActionContext = AutoMovieMotionHumanAuthoring.over(context, [base]);
    const sides: readonly AutoMovieHumanSide[] = ["left", "right"];
    return requireMotionValue(AutoMovieMotionHumanAuthoring.prepareResult(context, {
      phases,
      base,
      parts: sides.map((side: AutoMovieHumanSide): ReturnType<typeof AutoMovieMotionHumanFoot.plant> =>
        AutoMovieMotionHumanFoot.plant(over, {
          phases, side, target: unicycle.pedals[side], point: "ball",
          start: "start", end: "end", track: "live",
        }),
      ),
      decisive: "pedal",
    }));
  }

  test.each(["direct", "compiled"])("rides the saddle with both balls of the feet on the live pedals (%s)", (route: string): void => {
    const context: IAutoMovieMotionHumanActionContext<typeof unicycle> = motionActionContext(body, unicycle, seated);
    const plan: IAutoMovieMotionHumanPrepared = route === "direct"
      ? direct(context)
      : requireMotionValue(vehicleRidingUnicycle(context));
    assert.ok(nclose(plan.end, 2, 0));
    assert.equal(plan.decisive, "pedal");
    assert.ok(plan.contacts.some(({ part }: IAutoMovieMotionHumanPreparedContact): boolean => part === "seat"));
    const misses: string[] = [];
    const read: (t: number) => IAutoMovieMotionHumanPosture = vehicleRiderFixture.prepareRead(context, plan);
    const display: ReturnType<typeof AutoMovieMotionHumanPosture.prepareDisplay> =
      AutoMovieMotionHumanPosture.prepareDisplay(body);
    const carrier: IAutoMovieMotionHumanProp = fixture.props.find(
      (prop: IAutoMovieMotionHumanProp): boolean => prop.subject === "carrier",
    )!;
    for (const [side, part, socket] of [
      ["left", "leftFoot", "ballLeft"],
      ["right", "rightFoot", "ballRight"],
    ] as const) {
      const pedal: IAutoMovieMotionFrameTargetSite = unicycle.pedals[side];
      // The full action window, borne on this foot's own pedal site.
      const plant: IAutoMovieMotionHumanPreparedContact | undefined = plan.contacts.find(
        (contact: IAutoMovieMotionHumanPreparedContact): boolean =>
          contact.part === part &&
          contact.kind === "plant" &&
          contact.support.kind === "prop" &&
          contact.support.subject === pedal.entity &&
          contact.support.point === pedal.site,
      );
      assert.ok(plant !== undefined, `${part} plants on ${pedal.site}`);
      assert.ok(nclose(plant.start, 0, 0) && nclose(plant.end, 1, 0), `${part} plants for the whole ride`);
      // The ball of the foot, as sampled, sits on the carried pedal point.
      const ball: IAutoMovieMotionHumanBody["surfaces"]["sockets"]["ballLeft"] = body.surfaces.sockets[socket];
      const resolve: ReturnType<typeof AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint> =
        AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(ball);
      // The plant must still bear inside both default modifier ramps and at the final sample.
      for (const t of [0, 0.1, 1, 1.9, 2, 1.9, 0]) {
        const placed: IAutoMovieVector3 = resolve(
          body.poseResolution.resolveMap(display(read(t)))[AutoMovieCoreBoneIndex[ball.bone]]!,
        );
        const target: IAutoMovieVector3 = AutoMovieCoreVector3.add(
          carrier.points[pedal.site]!.point,
          { x: 0, y: 0, z: vehicleRiderFixture.SPEED * t },
        );
        if (!vclose(placed, target, AutoMovieCoreFilmTolerance.SITE))
          misses.push(`${part} ball ${JSON.stringify(placed)} on ${pedal.site} ${JSON.stringify(target)} at ${t} s`);
      }
    }
    assert.deepEqual(misses, []);
  });

  test("refuses a standing entry and a non-positive duration before the saddle is prepared", (): void => {
    const standing: IAutoMovieMotionError = readMotionFinding(
      vehicleRidingUnicycle(motionActionContext(body, unicycle, { ...seated, base: { kind: "standing" } })),
    );
    assert.equal(standing.kind, "base");
    assert.equal(standing.axis, "base");
    const instant: IAutoMovieMotionError = readMotionFinding(
      vehicleRidingUnicycle(motionActionContext(body, { ...unicycle, duration: 0 }, seated)),
    );
    assert.equal(instant.axis, "duration");
  });
});
