import { AutoMovieGeometryBoneIndex, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { nclose } from "@automovie/config";

import type {
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieVector3,
} from "@automovie/interface";
import { describe, test } from "vitest";

import {
  AutoMovieMotionHumanApparatus,
  AutoMovieMotionHumanObject,
} from "../../../index";
import { humanFixtureBody } from "../../../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../../../internal/test/motions/motionActionContext";
import { readMotionFinding } from "../../../internal/test/motions/readMotionFinding";
import { requireMotionValue } from "../../../internal/test/motions/requireMotionValue";
import { testAffordance } from "../../../internal/test/motions/testAffordance";

describe("AutoMovieMotionHumanApparatus", () => {
  test("monkeyTraverse mounts a level rope, supports hands and hooks, and refuses invalid entries", async () => {
    const body = await humanFixtureBody("m-average");
    const line: IAutoMovieVector3 = {
      x: 0,
      y: body.measure.shoulderHeight + body.measure.upperArm,
      z: body.measure.footLength,
    };
    const rope: IAutoMovieMotionHumanProp = {
      subject: "rope",
      fixed: true,
      frame: {
        position: { x: 0, y: 0, z: 0 },
        rotation: AutoMovieGeometryQuaternion.identity(),
      },
      points: {},
      affordances: [
        testAffordance("line", "bar", line, undefined, { length: 3.8 }),
        testAffordance("other", "bar", line, undefined, { length: 3.8 }),
      ],
    };
    const params: AutoMovieMotionHumanApparatus.IMonkeyTraverse = {
      rope: rope.subject,
      line: "line",
      along: 0.75,
    };
    const context = motionActionContext(body, params, { props: [rope] });
    const plan = requireMotionValue(
      AutoMovieMotionHumanApparatus.monkeyTraverse(context),
    );
    assert.equal(plan.yields?.length ?? 0, 0);
    assert.ok(plan.end > 0);
    const held = plan.contacts.filter(
      ({ support, end }) =>
        support.kind === "prop" &&
        support.subject === rope.subject &&
        end === 1,
    );
    for (const part of [
      "leftHand",
      "rightHand",
      "leftFoot",
      "rightFoot",
    ] as const)
      assert.ok(
        held.some((contact) => contact.part === part),
        `${part} keeps its last station on the rope`,
      );
    const replay = requireMotionValue(
      AutoMovieMotionHumanApparatus.monkeyTraverse(context),
    );
    assert.deepEqual(replay.events, plan.events);
    const farther = requireMotionValue(
      AutoMovieMotionHumanApparatus.monkeyTraverse({
        ...context,
        params: { ...params, along: 1.4 },
      }),
    );
    assert.ok(
      farther.end > plan.end,
      "a longer traverse takes longer on the rope",
    );

    const tilted: IAutoMovieMotionHumanProp = {
      ...rope,
      affordances: [
        testAffordance(
          "line",
          "bar",
          line,
          AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(10),
          { length: 3.8 },
        ),
      ],
    };
    const refusals: readonly [IAutoMovieMotionError, string, string][] = [
      [
        readMotionFinding(
          AutoMovieMotionHumanApparatus.monkeyTraverse(
            motionActionContext(body, params, { props: [tilted] }),
          ),
        ),
        "reach",
        "line",
      ],
      [
        readMotionFinding(
          AutoMovieMotionHumanApparatus.monkeyTraverse(
            motionActionContext(body, params, {
              props: [{ ...rope, fixed: false }],
            }),
          ),
        ),
        "reach",
        "line",
      ],
      [
        readMotionFinding(
          AutoMovieMotionHumanApparatus.monkeyTraverse({
            ...context,
            params: { ...params, along: 0 },
          }),
        ),
        "reach",
        "along",
      ],
      [
        readMotionFinding(
          AutoMovieMotionHumanApparatus.monkeyTraverse({
            ...context,
            entry: { ...context.entry, base: { kind: "hanging" } },
          }),
        ),
        "base",
        "base",
      ],
    ];
    for (const [finding, kind, axis] of refusals) {
      assert.equal(finding.kind, kind);
      assert.equal(finding.axis, axis);
    }
  });

  test("ropeSwing releases both grips at the authored second and lands on both feet", async () => {
    function world(
      position: IAutoMovieVector3,
    ): IAutoMovieMotionFrameTargetWorld {
      return {
        type: "world",
        transform: {
          position,
          rotation: AutoMovieGeometryQuaternion.identity(),
        },
      };
    }
    const body = await humanFixtureBody("m-average");
    const stage = motionActionContext(body, {});
    const anchor = world({ x: 0, y: 3, z: 0 });
    const landing = world({
      x: stage.entry.posture.root.x,
      y: -0.25,
      z: stage.entry.posture.root.z,
    });
    const rope: IAutoMovieMotionHumanProp = {
      subject: "rope",
      fixed: true,
      frame: {
        position: { x: 0, y: 3, z: 0 },
        rotation: AutoMovieGeometryQuaternion.identity(),
      },
      points: {},
      affordances: [
        testAffordance("grip", "bar", { x: 0, y: 0, z: 0 }, undefined, {
          length: 1,
        }),
      ],
    };
    const params: AutoMovieMotionHumanApparatus.IRopeSwing = {
      anchor,
      landing,
      rope: { type: "site", entity: rope.subject, site: "grip" },
      release: 0.6,
      seconds: 3,
    };
    const context = motionActionContext(body, params, {
      props: [rope],
      base: { kind: "hanging" },
    });
    const plan = requireMotionValue(
      AutoMovieMotionHumanApparatus.ropeSwing(context),
    );
    assert.equal(plan.decisive, "release");
    assert.ok(
      nclose(
        plan.events.find(({ name }) => name === "release")?.time ?? -1,
        params.release,
        1e-9,
      ),
    );
    assert.ok(
      nclose(
        plan.events.find(({ name }) => name === "relax")?.time ?? -1,
        params.seconds,
        1e-9,
      ),
    );
    assert.deepEqual(
      plan.contacts.map(({ part, kind }) => [part, kind]),
      [
        ["leftHand", "grip"],
        ["rightHand", "grip"],
        ["leftFoot", "plant"],
        ["rightFoot", "plant"],
      ],
    );
    assert.ok(nclose(plan.contacts[0]!.end * plan.end, params.release, 1e-6));
    assert.equal(plan.contacts[2]!.end, 1);
    assert.deepEqual(plan.interrupts.stand?.[0]?.keep, ["stanceFoot"]);
    assert.equal(
      readMotionFinding(
        AutoMovieMotionHumanApparatus.ropeSwing({
          ...context,
          params: { ...params, seconds: 0.1 },
        }),
      ).axis,
      "end",
    );
  });
  test("trampolineBounce publishes ordered flights and keeps both feet on the bed", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const standing = motionActionContext(body, {});
    const height =
      standing.entry.feet.left.ankle.y - body.rest[AutoMovieGeometryBoneIndex.leftFoot]!.y;
    const params: Omit<AutoMovieMotionHumanApparatus.ITrampolineBounce, "seconds"> = {
      bed: { type: "root", entity: "bed" },
      stiffness: { linear: 5000, cubic: 40000 },
      keep: 0.5,
      push: 0.25,
      apex: 0.3,
      count: 2,
    };
    const entry = {
      props: [
        {
          subject: "bed",
          frame: {
            position: { x: 0, y: height, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
          points: {},
        },
      ],
    };
    const seconds = 5;
    const context = motionActionContext(body, { ...params, seconds }, entry);
    const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(
      AutoMovieMotionHumanApparatus.trampolineBounce(context),
    );
    assert.equal(plan.decisive, "relax");
    assert.ok(nclose(plan.events.find(({ name }) => name === "relax")?.time ?? -1, seconds, 1e-9));
    assert.equal(plan.end, seconds);
    const flights = plan.events.filter(({ name }) =>
      /^(takeoff|apex|touchdown)/.test(name),
    );
    assert.deepEqual(
      flights.map(({ name }) => name),
      ["takeoff0", "apex0", "touchdown0", "takeoff1", "apex1", "touchdown1"],
    );
    assert.ok(flights.at(-1)!.time < seconds);
    assert.deepEqual(
      plan.contacts
        .filter(({ end }) => end === 1)
        .map(({ part, support }) => [part, support]),
      [
        ["leftFoot", { kind: "prop", subject: "bed" }],
        ["rightFoot", { kind: "prop", subject: "bed" }],
      ],
    );
    assert.deepEqual(plan.interrupts.stand?.[0]?.keep, ["stanceFoot"]);
    assert.equal(
      readMotionFinding(
        AutoMovieMotionHumanApparatus.trampolineBounce({
          ...context,
          params: { ...context.params, seconds: 0.1 },
        }),
      ).axis,
      "operands[0].props.end",
    );
  });

  test("ropeTraverse transfers hand over hand and keeps the final grip through its hold", async () => {
    const body = await humanFixtureBody("m-average");
    const standing = motionActionContext(body, {});
    const posture = {
      ...standing.entry.posture,
      root: { x: 0, y: 1, z: 0 },
      joints: {
        ...standing.entry.posture.joints,
        rightUpperArm: [118, 18, 0] as readonly [number, number, number],
        leftUpperArm: [108, 0, 0] as readonly [number, number, number],
        rightLowerArm: [94, 0, 0] as readonly [number, number, number],
        leftLowerArm: [75, 0, 0] as readonly [number, number, number],
      },
      limbs: {},
    };
    const bones = motionActionContext.prepareDisplay(body)(posture).bones;
    const first: IAutoMovieVector3 = AutoMovieMotionHumanObject.prepareGrip(
      body,
      { side: "right" },
    )(bones).position;
    const rail: IAutoMovieMotionHumanProp = {
      subject: "bar",
      fixed: true,
      frame: {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
      points: {
        first: { point: first, normal: { x: 0, y: 1, z: 0 } },
        second: {
          point: { ...first, x: first.x + 0.22 },
          normal: { x: 0, y: 1, z: 0 },
        },
      },
    };
    const params: AutoMovieMotionHumanApparatus.IRopeTraverse = {
      holds: [
        { type: "site", entity: rail.subject, site: "first" },
        { type: "site", entity: rail.subject, site: "second" },
      ],
      seconds: 1.5,
      hold: 0.2,
    };
    const context = motionActionContext(body, params, {
      posture,
      base: { kind: "hanging" },
      props: [rail],
      supports: [
        {
          part: "rightHand",
          kind: "grip",
          support: {
            kind: "prop",
            subject: rail.subject,
            point: "first",
            carries: false,
          },
        },
      ],
    });
    const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(
      AutoMovieMotionHumanApparatus.ropeTraverse(context),
    );
    assert.equal(plan.ends?.kind, "hanging");
    assert.equal(plan.decisive, "settle");
    assert.ok(nclose(plan.end, 1.7, 1e-9));
    for (const event of ["release1", "grasp2", "settle"])
      assert.ok(nclose(plan.events.find(({ name }) => name === event)?.time ?? -1, 1.5, 1e-9));
    const [release, grasp] = plan.contacts;
    assert.equal(plan.contacts.length, 2);
    assert.ok(release?.part === "rightHand" && release.kind === "grip" && release.start === 0);
    assert.ok(grasp?.part === "leftHand" && grasp.kind === "grip" && grasp.end === 1);
    assert.equal(grasp.support.kind, "prop");
    assert.equal(grasp.support.point, "second");
    assert.ok(nclose(release.end * plan.end, 1.5, 1e-6));
    assert.ok(nclose(grasp.start * plan.end, 1.5, 1e-6));
    assert.equal(plan.interrupts.ropeTraverse?.[0]?.window.start, "settle");
    assert.deepEqual(plan.interrupts.ropeTraverse?.[0]?.keep, ["grip"]);

    const longer = requireMotionValue(
      AutoMovieMotionHumanApparatus.ropeTraverse({
        ...context,
        params: { ...params, hold: 0.5 },
      }),
    );
    assert.ok(nclose(longer.end, 2, 1e-9), "the hold option extends the final hang");
    const refusal = readMotionFinding(
      AutoMovieMotionHumanApparatus.ropeTraverse({
        ...context,
        params: { ...params, seconds: 0 },
      }),
    );
    assert.equal(refusal.kind, "parameter");
    assert.equal(refusal.axis, "operands[0].props.end");
  });
});
