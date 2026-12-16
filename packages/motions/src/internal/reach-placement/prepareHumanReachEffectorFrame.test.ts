import { nclose } from "@automovie/config";
import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { prepareDisplayHumanPosture } from "../body-kinematics/prepareDisplayHumanPosture";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { toHumanMotionError } from "../human-refusal-diagnostics/toHumanMotionError";
import { freezeHumanReachTargets } from "../reach/freezeHumanReachTargets";
import { prepareHumanFrame } from "../reference-frames/prepareHumanFrame";
import { prepareHumanFrameLimbPlacePosture } from "../reference-frames/prepareHumanFrameLimbPlacePosture";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import type { HumanReachTrajectoryRead } from "./HumanReachTrajectoryRead";
import { observeHumanReach } from "./observeHumanReach";
import { prepareHumanReachEffectorFrame } from "./prepareHumanReachEffectorFrame";
import { prepareHumanReachTrajectoryArmResult } from "./prepareHumanReachTrajectoryArmResult";
import { prepareHumanReachTrajectoryLeg } from "./prepareHumanReachTrajectoryLeg";

function sameScalars(actual: readonly number[], expected: readonly number[]): void {
  assert.equal(actual.length, expected.length);
  for (const [i, value] of expected.entries()) {
    assert.ok(nclose(actual[i]!, value, 0));
    if (value === 0) assert.ok(Object.is(actual[i], value));
  }
}

function samePoint(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  sameScalars([actual.x, actual.y, actual.z], [expected.x, expected.y, expected.z]);
}

test("a frozen partner binds once while a live partner follows the reaction clock", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const standing: IAutoMovieMotionHumanPosture = motionActionContext(body, {}).entry.posture;
  const calls: number[] = [];
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {}, {
    offset: 1,
    partners: [{
      subject: "b",
      body,
      plan: {
        end: 3,
        events: [],
        contacts: [],
        posture(t: number): IAutoMovieMotionHumanPosture {
          calls.push(t);
          return { ...standing, root: { ...standing.root, x: t } };
        },
      },
    }],
  });
  type Reader = ReturnType<typeof prepareHumanReachEffectorFrame>;
  function prepare(track: "frozen" | "live"): Reader {
    return prepareHumanReachEffectorFrame(context, {
      side: "right",
      goal: {
        effector: { type: "foot", side: "right" },
        target: { type: "root", entity: "b" },
        track,
        align: "contact",
        delay: 0.125,
      },
      opening: 0.5, contact: 0.5, back: 0,
      shape: "relaxed", uses: [], variations: [],
    });
  }
  const frozen: Reader = prepare("frozen");
  sameScalars(calls, [1.5]);
  const axes: number[] = [];
  for (const t of [0.25, 0.75]) {
    const at: IAutoMovieRigidTransform = requireMotionValue(observeHumanReach(
      frozen, standing, t, (q: IAutoMovieQuaternion): void => { axes.push(q.w); },
    ));
    assert.equal(at.position.x, 1.5);
    assert.equal(at.rotation.w, 0);
  }
  assert.equal(frozen(standing, 0).position.x, 1.5);
  sameScalars(axes, [1, 1]);
  sameScalars(calls, [1.5]);
  const live: Reader = prepare("live");
  for (const [t, expected] of [[0.75, 1.75], [0.25, 1.125], [0.5, 1.5]] as const)
    assert.equal(requireMotionValue(observeHumanReach(live, standing, t)).position.x, expected);
});

test("read-first and observe-first retain their opening across mutable prop and consumer frames", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext =
    motionActionContext(await humanFixtureBody("m-average"), {}, { offset: 1 });
  const posture: IAutoMovieMotionHumanPosture = context.entry.posture;
  for (const first of ["read", "observe"] as const) {
    const calls: number[] = [];
    const shared: IAutoMovieRigidTransform = {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    };
    const prop: IAutoMovieMotionHumanPropReader = {
      prop: { subject: "marker", frame: shared, points: {} },
      frame(t: number): IAutoMovieRigidTransform {
        calls.push(t);
        shared.position.x = t;
        shared.rotation.w = t === 1.5 ? 1 : 0;
        shared.rotation.y = t === 1.5 ? 0 : 1;
        return shared;
      },
    };
    const read: ReturnType<typeof prepareHumanReachEffectorFrame> = prepareHumanReachEffectorFrame(
      { ...context, prop: (): IAutoMovieMotionHumanPropReader => prop },
      {
        side: "left", shape: "relaxed", uses: [], variations: [],
        opening: 0.5, contact: 0.5, back: 0,
        goal: {
          effector: { type: "foot", side: "left" },
          target: { type: "root", entity: "marker" },
          track: "frozen", align: "contact",
        },
      },
    );
    sameScalars(calls, [1.5]);
    prop.frame(2);
    const axes: number[] = [];
    function observe(): IAutoMovieRigidTransform {
      return requireMotionValue(observeHumanReach(read, posture, 0.75, (q: IAutoMovieQuaternion): void => {
        axes.push(q.w);
        q.w = 0;
      }));
    }
    const initial: IAutoMovieRigidTransform = first === "read" ? read(posture, 0) : observe();
    assert.equal(initial.position.x, 1.5);
    assert.equal(initial.rotation.z, 1);
    initial.position.x = -3;
    initial.rotation.z = -1;
    for (const sample of [observe(), read(posture, 1), observe()]) {
      assert.equal(sample.position.x, 1.5);
      assert.equal(sample.rotation.z, 1);
    }
    sameScalars(axes, first === "read" ? [1, 1] : [1, 1, 1]);
    sameScalars(calls, [1.5, 2]);
  }
});

test("a frozen site keeps warnings and refusals at the opening film second", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext =
    motionActionContext(await humanFixtureBody("m-average"), {}, { offset: 1 });
  const frame: IAutoMovieRigidTransform = {
    position: { x: 1, y: 2, z: 3 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  type Site = ReturnType<NonNullable<IAutoMovieMotionHumanPropReader["prepareSite"]>>;
  for (const refused of [false, true]) {
    const calls: number[] = [];
    const prop: IAutoMovieMotionHumanPropReader = {
      prop: { subject: "marker", frame, points: {} },
      frame: (): IAutoMovieRigidTransform => frame,
      prepareSite: (): Site => (t: number): ReturnType<Site> => {
        calls.push(t);
        if (calls.length > 1) return { success: true, value: frame };
        const error: IAutoMovieMotionError = toHumanMotionError({
          kind: "affordance", axis: "target.site", value: "top",
          reason: "the marker reaches its limit", fix: "move the marker",
        }, t);
        const warnings: IAutoMovieMotionError[] = [{ ...error, severity: "warning" }];
        return refused
          ? { success: false, value: null, errors: [error], warnings }
          : { success: true, value: frame, warnings };
      },
    };
    const read: ReturnType<typeof prepareHumanReachEffectorFrame> = prepareHumanReachEffectorFrame(
      { ...context, prop: (): IAutoMovieMotionHumanPropReader => prop },
      {
        side: "right", shape: "relaxed", uses: [], variations: [],
        opening: 0.5, contact: 0.5, back: 0,
        goal: {
          effector: { type: "foot", side: "right" },
          target: { type: "site", entity: "marker", site: "top" },
          track: "frozen",
        },
      },
    );
    assert.equal(read.fixed, undefined);
    sameScalars(calls, [1.5]);
    if (refused) assert.throws((): IAutoMovieRigidTransform => read(context.entry.posture, 0));
    else samePoint(read(context.entry.posture, 0).position, frame.position);
    for (const t of [0.75, 0.25]) {
      const result: ReturnType<typeof observeHumanReach<IAutoMovieRigidTransform>> =
        observeHumanReach(read, context.entry.posture, t);
      assert.equal(result.success, !refused);
      assert.equal(result.warnings?.[0]?.location?.filmTime, 1.5);
      if (!result.success) assert.equal(result.errors[0]?.location?.filmTime, 1.5);
    }
    sameScalars(calls, [1.5]);
  }
});

test("a returned hand or foot goal cannot move the next fixed socket", async (): Promise<void> => {
  const frame: IAutoMovieRigidTransform = {
    position: { x: 0.25, y: 0.5, z: 0.125 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    await humanFixtureBody("m-average"), {},
    { props: [{ subject: "marker", frame, points: {} }] },
  );
  for (const type of ["hand", "foot"] as const) {
    const prepare: typeof prepareHumanReachTrajectoryLeg =
      type === "hand" ? prepareHumanReachTrajectoryArmResult : prepareHumanReachTrajectoryLeg;
    const read: HumanReachTrajectoryRead = requireMotionValue(prepare(context, {
      side: "right", shape: "relaxed", uses: [], variations: [],
      opening: 0.5, contact: 0.5, back: 0,
      goal: {
        effector: { type, side: "right" },
        target: { type: "root", entity: "marker" },
        track: "frozen",
      },
    }));
    const first: IAutoMovieHumanLimbGoal = read(context.entry.posture, 0.5);
    assert.ok(first.rotation && first.contact);
    const point: IAutoMovieVector3 = { ...first.point };
    const rotation: IAutoMovieQuaternion = { ...first.rotation };
    const contact: IAutoMovieVector3 = { ...first.contact };
    first.point.x += 1;
    first.rotation.w += 1;
    first.contact.y += 1;
    const next: IAutoMovieHumanLimbGoal =
      requireMotionValue(observeHumanReach(read, context.entry.posture, 0.25));
    assert.ok(next.rotation && next.contact);
    samePoint(next.point, point);
    samePoint(next.rotation, rotation);
    sameScalars([next.rotation.w], [rotation.w]);
    samePoint(next.contact, contact);
    const site: IAutoMovieVector3 = AutoMovieCoreRigidTransform.preparePoint({
      position: next.point, rotation: next.rotation,
    })(next.contact);
    assert.ok(AutoMovieCoreVector3.distance(site, frame.position) < 1e-12);
  }
});

/**
 * A hand on an arm's `hang` or `carry` place, or on the performer's own palm
 * socket, is laid on a socket's surface frame: +Y its normal, +X its forward.
 *
 * Scenarios:
 *
 * 1. A grip on either side's hang and carry place lands its normal and forward
 *    on the place's +Y and +X (`frame`), or its normal against +Y with the
 *    forward kept (`contact`).
 * 2. On its hang place the wrist is the hung hand itself, placed and turned as
 *    the body displays it.
 * 3. A palm on the other hand's palm socket, offset in world axes, lies on or
 *    against that palm's normal with its forward kept, both carried by the
 *    other hand as the body displays it; an offset in the place's axes is read
 *    as the place.
 * 4. A world frame keeps the effector's forward on its +Z.
 */
test("a hand on a socket's frame lays the socket's forward on the frame's +X", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
  const posture: IAutoMovieMotionHumanPosture = context.entry.posture;
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const x: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
  const z: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
  const angle: number = AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE;
  const display: ReturnType<typeof prepareDisplayHumanPosture> =
    prepareDisplayHumanPosture(body, context.entry.pose);
  const bones: ReturnType<typeof preparePoseBones> =
    preparePoseBones(body, ["leftHand", "rightHand"]);
  function read(
    side: AutoMovieHumanSide,
    target: IAutoMovieMotionFrameTarget,
    align: "frame" | "contact",
    surface: "grip" | "palm" = "grip",
  ): IAutoMovieHumanLimbGoal {
    return requireMotionValue(prepareHumanReachTrajectoryArmResult(context, {
      side, shape: "relaxed", uses: [], variations: [],
      opening: 0.5, contact: 0.5, back: 0,
      goal: { effector: { type: "hand", side, surface }, target, align },
    }))(posture, 0.5);
  }
  /** Whether the laid surface meets the frame by its rule, forward on `ahead`. */
  function meets(
    label: string,
    goal: IAutoMovieHumanLimbGoal,
    socket: IAutoMovieHumanoidSurfaces.IFrame,
    at: IAutoMovieRigidTransform,
    align: "frame" | "contact",
    ahead: IAutoMovieVector3,
  ): void {
    faces(
      label,
      goal,
      socket,
      AutoMovieCoreQuaternion.rotateVector(at.rotation, up),
      AutoMovieCoreQuaternion.rotateVector(at.rotation, ahead),
      align,
    );
  }
  /** Whether the laid surface lies on `normal` (or against it) with its forward on `ahead`. */
  function faces(
    label: string,
    goal: IAutoMovieHumanLimbGoal,
    socket: IAutoMovieHumanoidSurfaces.IFrame,
    normal: IAutoMovieVector3,
    ahead: IAutoMovieVector3,
    align: "frame" | "contact",
  ): void {
    const surface: ReturnType<typeof laid> = laid(goal, socket);
    const facing: IAutoMovieVector3 = align === "frame"
      ? normal
      : AutoMovieCoreVector3.scale(normal, -1);
    const square: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      ahead,
      AutoMovieCoreVector3.scale(
        normal,
        AutoMovieCoreVector3.dot(ahead, normal) / AutoMovieCoreVector3.dot(normal, normal),
      ),
    );
    assert.ok(degrees(surface.normal, facing) <= angle, `${label} ${align} normal`);
    assert.ok(degrees(surface.forward, square) <= angle, `${label} ${align} forward`);
  }
  /** A bone of the posture as the body displays it. */
  function shown(
    on: IAutoMovieMotionHumanPosture,
    bone: "leftHand" | "rightHand",
  ): IAutoMovieResolvedBone {
    const resolved: IAutoMovieResolvedBone | undefined =
      bones(display(on))[AutoMovieCoreBoneIndex[bone]];
    assert.ok(resolved !== undefined);
    return resolved;
  }
  function frameOf(target: IAutoMovieMotionFrameTarget): IAutoMovieRigidTransform {
    return requireMotionValue(prepareHumanFrame(context, target)(
      (): IAutoMovieMotionHumanPosture => posture,
    ).at(0.5));
  }
  function degrees(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
    return (AutoMovieCoreVector3.angleBetween(a, b) * 180) / Math.PI;
  }
  /** The grip's world normal and forward, the forward made square to the normal. */
  function laid(
    goal: IAutoMovieHumanLimbGoal,
    socket: IAutoMovieHumanoidSurfaces.IFrame,
  ): { normal: IAutoMovieVector3; forward: IAutoMovieVector3 } {
    assert.ok(goal.rotation !== undefined);
    const normal: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
      AutoMovieCoreQuaternion.rotateVector(goal.rotation, socket.normal),
    );
    const ahead: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
      goal.rotation,
      socket.forward!,
    );
    return {
      normal,
      forward: AutoMovieCoreVector3.normalize(AutoMovieCoreVector3.subtract(
        ahead,
        AutoMovieCoreVector3.scale(normal, AutoMovieCoreVector3.dot(ahead, normal)),
      )),
    };
  }
  for (const side of ["left", "right"] as const) {
    const socket: IAutoMovieHumanoidSurfaces.IFrame = side === "left"
      ? body.surfaces.sockets.gripLeft
      : body.surfaces.sockets.gripRight;
    for (const name of ["hang", "carry"] as const) {
      const place: IAutoMovieMotionFrameTarget = { type: "place", name, side };
      const at: IAutoMovieRigidTransform = frameOf(place);
      for (const align of ["frame", "contact"] as const)
        meets(`${side} ${name}`, read(side, place, align), socket, at, align, x);
    }
    // On its hang place the wrist is the hung hand as the body displays it,
    // placed and turned as that hand.
    const hand: IAutoMovieResolvedBone = shown(
      prepareHumanFrameLimbPlacePosture(context, "hang", side, "arm", 0)(posture),
      side === "left" ? "leftHand" : "rightHand",
    );
    const hanging: IAutoMovieHumanLimbGoal = read(side, { type: "place", name: "hang", side }, "frame");
    assert.ok(hanging.rotation !== undefined);
    const off: number = AutoMovieCoreVector3.distance(hanging.point, hand.worldPosition);
    assert.ok(off <= AutoMovieCoreFilmTolerance.REFINEMENT, `${side} hung wrist ${(1000 * off).toFixed(3)} mm off`);
    const turned: number =
      (AutoMovieCoreQuaternion.angle(hanging.rotation, hand.worldRotation) * 180) / Math.PI;
    assert.ok(turned <= angle, `${side} hung hand turned ${turned.toFixed(3)} deg`);
    // A palm over the other hand's palm socket, a ball's depth above it in
    // world axes, as a fielder covers the glove: met against the other hand's
    // palm as the body displays it, its normal and forward carried by that
    // hand; and an offset in the hang place's own axes.
    const palm: IAutoMovieHumanoidSurfaces.IFrame = side === "left"
      ? body.surfaces.sockets.palmLeft
      : body.surfaces.sockets.palmRight;
    const glove: IAutoMovieHumanoidSurfaces.IFrame = side === "left"
      ? body.surfaces.sockets.palmRight
      : body.surfaces.sockets.palmLeft;
    const other: IAutoMovieQuaternion =
      shown(posture, side === "left" ? "rightHand" : "leftHand").worldRotation;
    const covered: IAutoMovieMotionFrameTarget = {
      type: "offset",
      of: { type: "site", site: side === "left" ? "palmRight" : "palmLeft" },
      axes: "world",
      transform: { position: { x: 0, y: 0.073, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    };
    for (const align of ["frame", "contact"] as const)
      faces(
        `${side} covering palm`,
        read(side, covered, align, "palm"),
        palm,
        AutoMovieCoreQuaternion.rotateVector(other, glove.normal),
        AutoMovieCoreQuaternion.rotateVector(other, glove.forward!),
        align,
      );
    const below: IAutoMovieMotionFrameTarget = {
      type: "offset",
      of: { type: "place", name: "hang", side },
      transform: { position: { x: 0, y: -0.01, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    };
    meets(`${side} hang offset`, read(side, below, "frame"), socket, frameOf(below), "frame", x);
    // A world frame keeps the forward on +Z, whatever frame it copies.
    const world: IAutoMovieMotionFrameTarget = {
      type: "world",
      transform: frameOf({ type: "place", name: "hang", side }),
    };
    meets(`${side} world`, read(side, world, "frame"), socket, frameOf(world), "frame", z);
    const hang: IAutoMovieMotionFrameTarget = { type: "place", name: "hang", side };
    const above: IAutoMovieMotionFrameTarget = {
      type: "world",
      transform: { ...world.transform, position: AutoMovieCoreVector3.add(world.transform.position, up) },
    };
    for (const degrees of [0, 35]) {
      const rotated: IAutoMovieMotionFrameTarget = {
        type: "turn", of: hang, from: world, to: above, degrees,
      };
      meets(`${side} turned`, read(side, rotated, "frame"), socket, frameOf(rotated), "frame", x);
    }
    for (const axes of ["a", "b", "world", "root"] as const) {
      const middle: IAutoMovieMotionFrameTarget = { type: "between", a: world, b: hang, axes };
      meets(`${side} between ${axes}`, read(side, middle, "frame"), socket, frameOf(middle), "frame",
        axes === "b" ? x : z);
    }
  }
});

test("freezing a palm before an offset preserves the live wrist and trace axes", async () => {
  const body = await humanFixtureBody("m-average");
  const context = motionActionContext(body, {});
  const posture = context.entry.posture;
  const target = { type: "site", site: "palmLeft" } as const;
  const phases = requireMotionValue(AutoMovieMotionHumanPhases.of(context, {
    approach: 0.5, hold: 1, release: 0.5,
  }));
  const goal = {
    effector: { type: "hand", side: "right", surface: "palm" },
    target,
    offset: {
      position: { x: 0.03, y: 0, z: 0.02 },
      rotation: AutoMovieCoreQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(35),
    },
  } as const;
  const [bound] = requireMotionValue(freezeHumanReachTargets(context, {
    phases,
    side: "right",
    stages: [{ type: "goal", start: "contact", goal: { ...goal, track: "frozen" } }],
  })).stages;
  assert.ok(bound?.type === "goal" && bound.goal.target.type === "world");
  const [live, frozen] = [goal, bound.goal].map((one) =>
    requireMotionValue(prepareHumanReachTrajectoryArmResult(context, {
      goal: one, side: "right", shape: "relaxed", uses: [], variations: [],
      opening: 0.5, contact: 0.5, back: 0.02,
      trace: (t) => ({ x: t * 0.05, y: 0, z: t * 0.03 }),
    })),
  );
  for (const time of [1, 0, 0.5]) {
    const a = live!(posture, time);
    const b = frozen!(posture, time);
    assert.ok(AutoMovieCoreVector3.distance(a.point, b.point) <= AutoMovieCoreFilmTolerance.REFINEMENT);
    assert.ok(AutoMovieCoreQuaternion.angle(a.rotation!, b.rotation!) <=
      AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE * Math.PI / 180);
  }
});
