import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import type {
  IAutoMovieMotionGazeAlternation,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanSkill,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import {
  AutoMovieMotionCompiler,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanHand,
  AutoMovieMotionHumanLook,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
} from "../../../../index";
import type { IMotionFeatureCase } from "../../../../executable/cases/feature/IMotionFeatureCase";
import type { IMotionFeaturePromise } from "../../../../executable/cases/feature/IMotionFeaturePromise";
import { humanFixtureBody } from "../../../../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../../../../internal/test/motions/motionActionContext";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";
import { requireMotionValue } from "../../../../internal/test/motions/requireMotionValue";

const identity = { x: 0, y: 0, z: 0, w: 1 };

/** Whether a dwell looks aside, its directions' shares summing to one. */
function whole(target: IAutoMovieMotionGazeAlternation.IDwell["target"]): boolean {
  return target.kind === "aside"
    && Math.abs(Object.values(target.directions).reduce((sum, value) => sum + value, 0) - 1) < 1e-12;
}

describe("AutoMovieMotionHumanLook", () => {
  test("glances names the partner as every turn's addressee through groupGlances", () => {
    const turns = [
      { speaker: "a", start: 1, end: 2, anchor: "first" },
      { speaker: "b", start: 2.5, end: 4 },
    ] as const;
    const direct = AutoMovieMotionHumanLook.glances({
      subject: "a",
      partner: "partner",
      turns: [...turns],
    });
    const grouped = AutoMovieMotionHumanLook.groupGlances({
      subject: "a",
      turns: turns.map((turn) => ({ ...turn, addressee: "partner" })),
    });
    assert.deepEqual(direct, grouped);
    assert.equal(direct.type, "gazeAlternation");
    assert.equal(direct.subject, "a");
    assert.deepEqual(direct.spans.map(({ start, end, anchor }) => ({ start, end, anchor })), [
      { start: 1, end: 2, anchor: "first" },
      { start: 2.5, end: 4, anchor: undefined },
    ]);
  });

  test("groupGlances has speakers look at the addressee and listeners at the speaker", () => {
    const turns = [
      { speaker: "a", addressee: "b", start: 0.5, end: 1.5 },
      { speaker: "b", addressee: "c", start: 2, end: 3 },
    ] as const;
    const gaze: IAutoMovieMotionGazeAlternation = AutoMovieMotionHumanLook.groupGlances({
      subject: "a",
      turns: [...turns],
    });
    assert.equal(gaze.spans.length, 2);
    const speaker = gaze.spans[0]!;
    const listener = gaze.spans[1]!;
    // The speaker opens on the addressee, the listener on the speaker, each
    // then looking aside. The mean looks, seconds, and the directions of the
    // looks aside are those Acarturk et al. measured for speakers and
    // listeners (2021, J Eye Mov Res 14(1):1, Tables 3 and 5).
    assert.deepEqual(speaker.dwells, [
      { target: { kind: "person", subject: "b", region: "face" }, mean: 1.82 },
      { target: { kind: "aside", directions: { right: 0.39, left: 0.19, down: 0.2, diagonal: 0.19, up: 0.03 } }, mean: 0.83 },
    ]);
    assert.deepEqual(listener.dwells, [
      { target: { kind: "person", subject: "b", region: "face" }, mean: 3.89 },
      { target: { kind: "aside", directions: { diagonal: 1 } }, mean: 0.29 },
    ]);
    assert.ok([speaker, listener].every(({ dwells }) => whole(dwells[1]!.target)));
  });

  test("glances and groupGlances turn each person's eyes to the face they look at as a turn opens, the speaker's to the addressee and the listener's to the speaker, for any body", (): void => {
    // `a` talks to `b` from 0.5 s to 2.5 s, and `b` answers from 3 s to 5 s.
    // `b` stands ahead and to `a`'s left, facing `a`, so no look is straight ahead.
    const turns = [
      { speaker: "a", addressee: "b", start: 0.5, end: 2.5 },
      { speaker: "b", addressee: "a", start: 3, end: 5 },
    ] as const;
    const gazes = [
      AutoMovieMotionHumanLook.glances({ subject: "a", partner: "b", turns: turns.map(({ speaker, start, end }) => ({ speaker, start, end })) }),
      AutoMovieMotionHumanLook.groupGlances({ subject: "b", turns: [...turns] }),
    ];
    // Each look is judged a quarter second into its turn, which it opened.
    const clock: readonly playHumanOperand.IPhase[] = [
      { name: "wait", length: 0.75 },
      { name: "first", length: 2.5, event: true },
      { name: "second", length: 2, event: true },
    ];
    const eyes = (subject: "a" | "b", turn: "first" | "second"): IMotionFeaturePromise => ({
      type: "aim",
      subject,
      bone: "leftEye",
      at: { type: "region", subject: subject === "a" ? "b" : "a", region: "face" },
      during: { type: "at", instants: [{ type: "event", subject: "a", event: turn, action: "act" }] },
      maximum: AutoMovieCoreFilmTolerance.SITE_ATTITUDE,
    });
    playHumanOperand.keeps(["m-average", "f-small"].map((body): IMotionFeatureCase => ({
      name: `look-glances-${body}`,
      performers: [
        { subject: "a", body },
        { subject: "b", body, at: { x: 0.8, y: 0, z: 1.2 }, yaw: 180 + Math.atan2(0.8, 1.2) * 180 / Math.PI },
      ],
      // The conversation's gaze, which the performance must play for each
      // person. No input field takes it yet (#5433), so it rides beside them.
      ...{ gazes },
      composition: playHumanOperand.compose({
        phases: clock,
        // The hands rest; only the gaze moves the eyes.
        declare: () => [AutoMovieMotionHumanHand.shape({ side: "left", shape: "relaxed", start: "wait" })],
      }),
      promises: [eyes("a", "first"), eyes("b", "first"), eyes("a", "second"), eyes("b", "second")],
    })));
  });

  test("aim points the bone axis at a frozen target and refuses an unrelated root or zero axis", async (): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
    const timing = AutoMovieMotionHumanPhases.sequenceResult<"aim">({
      phases: [{ name: "aim", length: 1, fixed: true, event: false }],
    });
    const prepare = AutoMovieMotionCompiler.human<"aim">({
      type: "human",
      timing,
      base: { type: "entered", props: {} },
      parts: [{ type: "input", operation: "aim", index: 0 }],
      policy: {},
    });
    const target = { x: 0.8, y: 1.5, z: 1.5 };
    const operand = AutoMovieMotionHumanLook.aim<"aim" | "start" | "end">({
      start: "start",
      end: "end",
      effector: { type: "bone", bone: "head" },
      axis: { x: 0, y: 0, z: 1 },
      root: "neck",
      target: {
        type: "world",
        transform: { position: target, rotation: identity },
      },
      track: "frozen",
    });
    assert.equal(operand.type, "aim");
    const motion: IAutoMovieMotionHumanPrepared = requireMotionValue(
      prepare(context, { operands: [operand] }),
    );
    const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
    const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
    const direction = (time: number) => {
      const posture = read(time, [], undefined, context.entry.posture);
      const bones = body.poseResolution.resolveMap(display(posture));
      const head = bones[AutoMovieGeometryBoneIndex.head]!;
      return {
        at: head.worldPosition,
        axis: AutoMovieGeometryQuaternion.rotateVector(head.worldRotation, { x: 0, y: 0, z: 1 }),
      };
    };
    const aimed = direction(0.5);
    const toTarget = AutoMovieGeometryVector3.normalize(
      AutoMovieGeometryVector3.subtract(target, aimed.at),
    );
    assert.ok(AutoMovieGeometryVector3.dot(aimed.axis, toTarget) > 0.999, `${AutoMovieGeometryVector3.dot(aimed.axis, toTarget)}`);
    const again = direction(0.5);
    assert.ok(AutoMovieGeometryVector3.distance(aimed.axis, again.axis) < 1e-12);

    for (const [props, kind, axis] of [
      [{ ...operand.props, root: "leftUpperArm" as const }, "parameter", "operands[0].props.root"],
      [{ ...operand.props, axis: { x: 0, y: 0, z: 0 } }, "parameter", "operands[0].props.axis"],
      [{
        ...operand.props,
        effector: { type: "held" as const, prop: "absent", site: "beam" },
      }, "affordance", "operands[0].props.effector"],
    ] as const) {
      const refused = prepare(context, { operands: [{ type: "aim", props }] });
      assert.equal(refused.success, false);
      assert.equal(refused.errors[0]?.kind, kind);
      assert.equal(refused.errors[0]?.axis, axis);
    }
  });

  test("tilt rolls and turns the head toward the named shoulder and returns to rest", async (): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
    const timing = AutoMovieMotionHumanPhases.sequenceResult<"tilt">({
      phases: [{ name: "tilt", length: 1, fixed: true, event: false }],
    });
    const prepare = AutoMovieMotionCompiler.human<"tilt">({
      type: "human",
      timing,
      base: { type: "entered", props: {} },
      parts: [{ type: "input", operation: "lookTilt", index: 0 }],
      policy: {},
    });
    const readTilt = (
      at: IAutoMovieMotionHumanActionContext,
      toward: "left" | "right",
      roll: number | ReturnType<typeof tiltRange>,
    ) => {
      const operand = AutoMovieMotionHumanLook.tilt<"tilt" | "start" | "end">({
        start: "start",
        end: "end",
        roll,
        yaw: 6,
        toward,
      });
      assert.equal(operand.type, "lookTilt");
      const motion = requireMotionValue(prepare(at, { operands: [operand] }));
      const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
      const joints = (time: number) => read(time, [], undefined, at.entry.posture).joints;
      return { start: joints(0), peak: joints(0.5), end: joints(1) };
    };
    const tiltRange = () => ({
      key: "tilt.roll",
      novice: 4,
      elite: 18,
      unit: "degrees" as const,
      source: { type: "provisional" as const, missing: "a measured lateral head flexion" },
    });
    const left = readTilt(context, "left", 20);
    const right = readTilt(context, "right", 20);
    const bent = (joints: typeof left.peak, axis: 1 | 2): number =>
      (joints.neck?.[axis] ?? 0) + (joints.head?.[axis] ?? 0);
    assert.ok(Math.abs(bent(left.peak, 1) + 20) < 1e-6, `${bent(left.peak, 1)}`);
    assert.ok(Math.abs(bent(right.peak, 1) - 20) < 1e-6, `${bent(right.peak, 1)}`);
    assert.ok(Math.abs(bent(left.peak, 2) - 6) < 1e-6, `${bent(left.peak, 2)}`);
    assert.ok(Math.abs(bent(left.start, 1)) < 1e-9 && Math.abs(bent(left.end, 1)) < 1e-9);
    assert.ok(Math.abs(bent(left.start, 2)) < 1e-9 && Math.abs(bent(left.end, 2)) < 1e-9);

    const withSkill = (p: number): IAutoMovieMotionHumanActionContext => ({
      ...context,
      skill: {
        ...context.skill,
        p,
        axes: Object.fromEntries(
          Object.entries(context.skill.axes).map(([key]) => [key, p]),
        ) as IAutoMovieMotionHumanSkill["axes"],
      },
    });
    const novice = readTilt(withSkill(0), "left", tiltRange());
    const elite = readTilt(withSkill(1), "left", tiltRange());
    assert.ok(Math.abs(bent(novice.peak, 1) + 4) < 1e-6, `${bent(novice.peak, 1)}`);
    assert.ok(Math.abs(bent(elite.peak, 1) + 18) < 1e-6, `${bent(elite.peak, 1)}`);
  });
});
