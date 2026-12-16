import { nclose, vclose } from "@automovie/config";
import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreKinematics,
  AutoMovieCoreQuaternion,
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
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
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
          start: "start", end: "end", track: "live", fall: 0,
        }),
      ),
      decisive: "pedal",
    }));
  }

  test.each(["direct", "compiled", "braking"])("rides the saddle with both balls of the feet on the live pedals (%s)", (route: string): void => {
    // With constant deceleration from 0.16 m/s to rest, the opening
    // speed doubles but total travel remains the fixture's 0.16 m.
    function travel(t: number): number {
      return route === "braking" ? 0.16 * t - 0.04 * t * t : vehicleRiderFixture.SPEED * t;
    }
    const context: IAutoMovieMotionHumanActionContext<typeof unicycle> = motionActionContext(body, unicycle, {
      ...seated,
      props: route !== "braking" ? fixture.props : fixture.props.map(
        (prop: IAutoMovieMotionHumanProp): IAutoMovieMotionHumanProp => prop.subject !== "carrier" ? prop : {
          ...prop,
          motion: (film: number): IAutoMovieRigidTransform => ({
            position: { x: 0, y: 0, z: travel(film - vehicleRiderFixture.OFFSET) },
            rotation: prop.frame.rotation,
          }),
        },
      ),
    });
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
    const seat: IAutoMovieMotionHumanBody["surfaces"]["sockets"]["seat"] = body.surfaces.sockets.seat;
    const resolveSeat: ReturnType<typeof AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint> =
      AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(seat);
    for (const t of [0, 1.9, 2, 1]) {
      const pelvis: IAutoMovieVector3 = resolveSeat(
        body.poseResolution.resolveMap(display(read(t)))[AutoMovieCoreBoneIndex[seat.bone]]!,
      );
      const saddle: IAutoMovieVector3 = AutoMovieCoreVector3.add(
        carrier.points[fixture.seat.site]!.point,
        { x: 0, y: 0, z: travel(t) },
      );
      if (!vclose(pelvis, saddle, AutoMovieCoreFilmTolerance.SITE))
        misses.push(`seat ${JSON.stringify(pelvis)} on ${JSON.stringify(saddle)} at ${t} s`);
    }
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
      // A foot can enter on its pedal at a different heading. Turn about
      // the bearing without jumping the ankle or leaving the moving site.
      const initial: IAutoMovieResolvedBone = body.poseResolution.resolveMap(
        display(read(0)),
      )[AutoMovieCoreBoneIndex[part]]!;
      const angle: number = AutoMovieCoreQuaternion.angle(
        initial.worldRotation, context.entry.feet[side].rotation,
      ) * 180 / Math.PI;
      if (!(angle <= AutoMovieCoreFilmTolerance.SITE_ATTITUDE) ||
          !vclose(initial.worldPosition, context.entry.feet[side].ankle, AutoMovieCoreFilmTolerance.JUMP))
        misses.push(`${part} jumped to ${JSON.stringify(initial.worldPosition)} by ${angle} degrees`);
      const turned: IAutoMovieResolvedBone = body.poseResolution.resolveMap(
        display(read(0.2)),
      )[AutoMovieCoreBoneIndex[part]]!;
      const remaining: number = AutoMovieCoreQuaternion.angle(
        turned.worldRotation, carrier.frame.rotation,
      ) * 180 / Math.PI;
      if (!(remaining <= AutoMovieCoreFilmTolerance.SITE_ATTITUDE))
        misses.push(`${part} still off by ${remaining} degrees at the end of the approach`);
      // The plant must still bear inside both default modifier ramps and at the final sample.
      for (const t of [0, 0.05, 0.1, 0.2, 1, 1.9, 2, 1.9, 0]) {
        const placed: IAutoMovieVector3 = resolve(
          body.poseResolution.resolveMap(display(read(t)))[AutoMovieCoreBoneIndex[ball.bone]]!,
        );
        const target: IAutoMovieVector3 = AutoMovieCoreVector3.add(
          carrier.points[pedal.site]!.point,
          { x: 0, y: 0, z: travel(t) },
        );
        if (!vclose(placed, target, AutoMovieCoreFilmTolerance.SITE))
          misses.push(`${part} ball ${JSON.stringify(placed)} on ${pedal.site} ${JSON.stringify(target)} at ${t} s, entry heading offset ${AutoMovieCoreQuaternion.angle(initial.worldRotation, carrier.frame.rotation) * 180 / Math.PI} degrees`);
      }
    }
    assert.deepEqual(misses, []);
  });

  test("a reachable displaced pedal is approached from the displayed foot", (): void => {
    const carrier: IAutoMovieMotionHumanProp = fixture.props.find(
      (prop: IAutoMovieMotionHumanProp): boolean => prop.subject === "carrier",
    )!;
    const pedal: string = unicycle.pedals.left.site;
    const entry: IAutoMovieVector3 = carrier.points[pedal]!.point;
    const raised: IAutoMovieVector3 = { ...entry, y: entry.y + 0.04 };
    const context: IAutoMovieMotionHumanActionContext<typeof unicycle> = motionActionContext(body, unicycle, {
      ...seated,
      props: [{
        ...carrier,
        points: {
          ...carrier.points,
          [pedal]: { ...carrier.points[pedal]!, point: raised },
        },
      }],
    });
    const read: (t: number) => IAutoMovieMotionHumanPosture = vehicleRiderFixture.prepareRead(
      context, requireMotionValue(vehicleRidingUnicycle(context)),
    );
    const display: ReturnType<typeof AutoMovieMotionHumanPosture.prepareDisplay> =
      AutoMovieMotionHumanPosture.prepareDisplay(body);
    const ball: IAutoMovieMotionHumanBody["surfaces"]["sockets"]["ballLeft"] = body.surfaces.sockets.ballLeft;
    const resolve: ReturnType<typeof AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint> =
      AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(ball);
    for (const t of [2, 0.2, 0, 0.01, 0.005]) {
      const position: IAutoMovieVector3 = resolve(
        body.poseResolution.resolveMap(display(read(t)))[AutoMovieCoreBoneIndex[ball.bone]]!,
      );
      const expected: IAutoMovieVector3 = t < 0.2
        ? entry
        : { ...raised, z: raised.z + vehicleRiderFixture.SPEED * t };
      assert.ok(vclose(position, expected, AutoMovieCoreFilmTolerance.SITE),
        `at ${t} s expected ${JSON.stringify(expected)}, got ${JSON.stringify(position)}`);
    }
  });

  test("reads the pedals only over an admitted saddle and reports them in side order", (): void => {
    const reads: string[] = [];
    const absent: ReturnType<typeof vehicleRidingUnicycle> = vehicleRidingUnicycle(motionActionContext(body, {
      ...unicycle,
      site: { ...fixture.seat, entity: "absent" },
      pedals: {
        get left(): IAutoMovieMotionFrameTargetSite {
          reads.push("left");
          return unicycle.pedals.left;
        },
        get right(): IAutoMovieMotionFrameTargetSite {
          reads.push("right");
          return unicycle.pedals.right;
        },
      },
    }, seated));
    assert.equal(absent.value, null);
    assert.deepEqual(
      absent.success ? [] : absent.errors.map(({ kind, axis, value }: IAutoMovieMotionError): unknown[] => [kind, axis, value]),
      [["affordance", "prop", "absent"]],
    );
    assert.deepEqual(reads, []);

    const findings: (readonly IAutoMovieMotionError[])[] = [];
    function missing(side: AutoMovieHumanSide): IAutoMovieMotionFrameTargetSite {
      return vehicleRiderFixture.site("carrier", `${side}Missing`);
    }
    function refuse(pedals: AutoMovieMotionHumanVehicleRiding.IUnicycle["pedals"]): IAutoMovieMotionHumanPrepared | null {
      const refused: ReturnType<typeof vehicleRidingUnicycle> = vehicleRidingUnicycle(
        motionActionContext(body, { ...unicycle, pedals }, seated),
      );
      assert.ok(!refused.success);
      findings.push(refused.errors);
      return refused.value;
    }
    const left: IAutoMovieMotionHumanPrepared | null = refuse({ left: missing("left"), right: unicycle.pedals.right });
    const right: IAutoMovieMotionHumanPrepared | null = refuse({ left: unicycle.pedals.left, right: missing("right") });
    const both: IAutoMovieMotionHumanPrepared | null = refuse({ left: missing("left"), right: missing("right") });
    const [lone, other, paired] = findings;
    assert.equal(lone?.length, 1);
    assert.match(JSON.stringify(lone), /leftMissing/);
    assert.equal(other?.length, 1);
    assert.match(JSON.stringify(other), /rightMissing/);
    assert.deepEqual(paired, [...lone!, ...other!]);
    for (const [kept, parts] of [[left, ["seat"]], [right, ["seat", "leftFoot"]], [both, ["seat"]]] as const)
      assert.deepEqual(kept?.contacts.map(({ part }: IAutoMovieMotionHumanPreparedContact): string => part), parts);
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
