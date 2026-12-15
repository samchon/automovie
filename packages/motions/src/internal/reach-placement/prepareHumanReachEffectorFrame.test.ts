import { nclose } from "@automovie/config";
import { AutoMovieCoreRigidTransform, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { toHumanMotionError } from "../human-refusal-diagnostics/toHumanMotionError";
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
