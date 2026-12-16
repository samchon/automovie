import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { nclose } from "@automovie/config";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindowPropSupport,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAerial,
} from "../../../index";
import { readMotionFinding } from "../../../internal/test/motions/readMotionFinding";
import { requireMotionValue } from "../../../internal/test/motions/requireMotionValue";
import { humanFixtureBody } from "../../../internal/test/motions/humanFixtureBody";
import {
  motionActionContext,
} from "../../../internal/test/motions/motionActionContext";

describe("flight from and onto a raised surface", (): void => {
  const on: IAutoMovieMotionHumanContactWindowPropSupport =
    { kind: "prop", subject: "box", point: "top" };
  const box: IAutoMovieMotionHumanProp = {
    subject: "box",
    fixed: true,
    frame: {
      position: { x: 0, y: 0.1, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
    points: { top: { point: { x: 0, y: 0.3, z: 0 }, normal: { x: 0, y: 1, z: 0 } } },
  };
  const entry: motionActionContext.IOptions = {
    at: { x: 0, y: 0.4, z: 0 },
    props: [box],
  };

  test("takes off from the fixture bearing both soles", async (): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(
      AutoMovieMotionHumanAerial.jump(motionActionContext(body, { apex: 0.25, push: 0.5 }, {
        ...entry,
        supports: [
          { part: "leftFoot", kind: "plant", support: on },
          { part: "rightFoot", kind: "plant", support: on },
        ],
      })),
    );
    assert.deepEqual(plan.contacts.map((contact: (typeof plan.contacts)[number]): typeof contact.support => contact.support), [on, on, on, on]);
    assert.equal(plan.ends?.kind, "airborne");
  });

  test("touches the raised surface and refuses a floor or moving support at that height", async (): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const airborne: motionActionContext.IOptions = {
      ...entry,
      base: { kind: "airborne" },
      supports: [],
      velocity: { x: 0, y: -0.8, z: 0 },
    };
    const landed: IAutoMovieMotionHumanPrepared = requireMotionValue(
      AutoMovieMotionHumanAerial.land(motionActionContext(body, { recover: 0.6, on }, airborne)),
    );
    assert.deepEqual(landed.contacts.map((contact: (typeof landed.contacts)[number]): typeof contact.support => contact.support), [on, on]);
    assert.equal(landed.ends?.kind, "standing");
    assert.equal(readMotionFinding(AutoMovieMotionHumanAerial.land(
      motionActionContext(body, { recover: 0.6 }, airborne),
    )).path, "target");
    assert.equal(readMotionFinding(AutoMovieMotionHumanAerial.land(
      motionActionContext(body, { recover: 0.6, on }, {
        ...airborne,
        props: [{ ...box, fixed: false }],
      }),
    )).path, "support");
  });

  test("admits the absorbing clock before reading the touchdown support", async (): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanAerial.ILand> =
      motionActionContext(body, { recover: -1, on }, {
        ...entry,
        base: { kind: "airborne" },
        supports: [],
        velocity: { x: 0, y: -0.8, z: 0 },
      });
    const reads: string[] = [];
    const refused: ReturnType<typeof AutoMovieMotionHumanAerial.land> = AutoMovieMotionHumanAerial.land({
      ...context,
      prop: (subject: string): IAutoMovieMotionHumanPropReader => {
        reads.push(subject);
        return context.prop(subject);
      },
    });
    assert.equal(readMotionFinding(refused).axis, "phases[0].length");
    assert.equal(refused.value, null);
    assert.deepEqual(reads, [], "a refused recovery reads no landing support");
  });
});

describe("sport canopy descent plan", () => {
  /**
   * Preserve the canopy descent's action clock and airborne handoff.
   *
   * Scenarios:
   *
   * 1. Plan an airborne entrance through opening, a 1.2 s inflation and
   *    touchdown. Each seeded placement reads its landing frame at the exit once.
   *    A later placement and a new seed keep the local cues.
   * 2. Touchdown is decisive and the plan creates no ground contacts.
   * 3. A supported entry and a canopy trigger too close to the ground refuse.
   */
  test("Preserve the canopy descent's action clock and airborne handoff", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const params: AutoMovieMotionHumanAerial.ICanopyDescent = {
      drag: 0.5,
      canopy: { height: 120, drag: 35, inflation: 1.2 },
      keys: [
        {
          time: "deploy",
          posture: { yaw: 0, pitch: 0, roll: 0, lift: 0, joints: {} },
        },
        {
          time: "full",
          stop: true,
          posture: { yaw: 0, pitch: 0, roll: 0, lift: 0, joints: {} },
        },
      ],
    };
    const options: motionActionContext.IOptions = {
      at: { x: 3, y: 2400, z: -2 },
      base: { kind: "airborne" },
      supports: [],
    };
    const reads: number[] = [];
    function descentAt(
      placement: motionActionContext.IOptions,
    ): IAutoMovieMotionHumanPrepared {
      const context: IAutoMovieMotionHumanActionContext<
        AutoMovieMotionHumanAerial.ICanopyDescent
      > = motionActionContext(
        body,
        {
          ...params,
          land: { type: "root", entity: "landing" },
        },
        placement,
      );
      const root: IAutoMovieVector3 =
        context.entry.pose.root?.translation ?? context.entry.posture.root;
      const frame: IAutoMovieRigidTransform = {
        position: { x: root.x, y: 0, z: root.z },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      };
      const landing: IAutoMovieMotionHumanPropReader = {
        prop: { subject: "landing", frame, points: {} },
        frame(second: number): IAutoMovieRigidTransform {
          reads.push(second);
          return frame;
        },
      };
      return requireMotionValue(AutoMovieMotionHumanAerial.canopyDescent({
        ...context,
        prop: (subject: string): IAutoMovieMotionHumanPropReader =>
          subject === "landing" ? landing : context.prop(subject),
      }));
    }
    const plan: IAutoMovieMotionHumanPrepared = descentAt(options);
    const shifted: IAutoMovieMotionHumanPrepared = descentAt({
      ...options,
      offset: 25,
      seed: "canopy-second-take",
    });
    assert.deepStrictEqual(reads, [0, 25], "one landing read at each film exit");
    assert.deepStrictEqual(plan.events.map(({ name }): string => name), ["opened", "inflated", "touchdown"], "descent cues");
    const [opened, inflated, touchdown] = plan.events;
    assert.ok(opened!.time > 0 &&
        nclose(inflated!.time, opened!.time + 1.2, 1e-9) &&
        inflated!.time < touchdown!.time &&
        nclose(touchdown!.time, plan.end, 1e-9), "opening and inflation come before touchdown at action-local seconds");
    assert.ok(shifted.events.length === plan.events.length &&
        shifted.events.every(
          ({ name, time }, index: number): boolean =>
            name === plan.events[index]!.name &&
            nclose(time, plan.events[index]!.time, 1e-9),
        ), "placement and seed preserve the local cues");
    assert.deepStrictEqual([plan.decisive, plan.ends?.kind, plan.contacts.length], ["touchdown", "airborne", 0], "airborne handoff");

    const supported = readMotionFinding(AutoMovieMotionHumanAerial.canopyDescent(
          motionActionContext(body, params, {
            ...options,
            base: { kind: "standing" },
          }),
    ));
    const tooLow = readMotionFinding(AutoMovieMotionHumanAerial.canopyDescent(
          motionActionContext(
            body,
            { ...params, canopy: { ...params.canopy, height: 1 } },
            options,
          ),
    ));
    assert.deepStrictEqual([supported.kind, supported.path], ["base", "base"], "supported entry");
    assert.deepStrictEqual([tooLow.kind, tooLow.path], ["parameter", "canopy.height"], "late inflation");
  });
});
