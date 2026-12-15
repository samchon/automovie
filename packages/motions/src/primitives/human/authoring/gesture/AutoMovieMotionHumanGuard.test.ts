import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGuard,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { nclose, vclose } from "@automovie/config";
import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanGuard,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
} from "../../../../index";
import { humanFixtureBody } from "../../../../internal/test/motions/humanFixtureBody";
import { preparePosedHumanGuard } from "../../../../internal/body-kinematics/preparePosedHumanGuard";
import {
  motionActionContext,
} from "../../../../internal/test/motions/motionActionContext";
import { readMotionFinding } from "../../../../internal/test/motions/readMotionFinding";
import { requireMotionValue } from "../../../../internal/test/motions/requireMotionValue";

/**
 * The guard holds both wrists at places read on the entered body.
 *
 * Scenarios:
 *
 * 1. Moving the entry 1 m sideways and turning it 90 degrees moves and
 *    turns both wrists and elbows by the same rigid motion.
 * 2. Changing the lead reflects the wrists across the body's midline.
 * 3. The boxing guard places both wrists differently from the open guard.
 * 4. Holding only the left arm claims that arm and preserves the right arm's
 *    entry position. The guard emits no event or cue.
 * 5. A reversed window and an empty list of arms refuse on their own axes.
 */
describe("guard hold", () => {
  test("The guard holds both wrists at places read on the entered body", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
    const wrists = ["leftHand", "rightHand"] as const;
    const elbows = ["leftLowerArm", "rightLowerArm"] as const;
    const bones = body.poseResolution.prepareBones([...wrists, ...elbows]);
    const position = (
      shown: IAutoMovieResolvedBones,
      bone: (typeof wrists)[number] | (typeof elbows)[number],
    ): IAutoMovieVector3 => shown[AutoMovieCoreBoneIndex[bone]]!.worldPosition;

    function clock(
      context: IAutoMovieMotionHumanActionContext<object>,
    ): IAutoMovieMotionHumanPhases<"hold" | "start" | "end"> {
      return requireMotionValue(AutoMovieMotionHumanPhases.sequenceResult(context, {
        phases: [{ name: "hold", length: 0.5, fixed: true, event: false }],
      }));
    }

    function hold(
      context: IAutoMovieMotionHumanActionContext<object>,
      props: Pick<IAutoMovieMotionHumanGuard.IHold, "lead" | "style" | "sides"> = {},
    ) {
      const phases = clock(context);
      const motion: IAutoMovieMotionHumanPrepared = requireMotionValue(AutoMovieMotionHumanAuthoring.prepareResult(context, {
        phases,
        base: AutoMovieMotionHumanBase.entered(context, { phases }),
        parts: [
          requireMotionValue(AutoMovieMotionHumanGuard.hold(context, {
            phases,
            start: "start",
            end: "end",
            lead: "left",
            ...props,
          })),
        ],
      }));
      const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
      const posture = read(0.25, [], undefined, context.entry.posture);
      return { motion, posture, shown: bones.map(display(posture)) };
    }

    const here = motionActionContext(body, {});
    const first = hold(here);
    const rotated = motionActionContext(body, {}, {
      posture: {
        ...here.entry.posture,
        joints: { ...here.entry.posture.joints, chest: [8, 0, -15], neck: [0, 0, 15] },
      },
    });
    const covered = hold(rotated, { style: "kickboxing" });
    const targets = preparePosedHumanGuard(body, "left", "kickboxing")(rotated.entry.pose);
    for (const side of ["left", "right"] as const) {
      const shown = position(covered.shown, `${side}Hand`);
      assert.ok(AutoMovieCoreVector3.distance(shown, targets[`${side}Arm`].point) <=
        body.measure.forearmRadius, "the replayed wrist covers its turning guard region");
      const socket = side === "left" ? body.surfaces.sockets.fistLeft : body.surfaces.sockets.fistRight;
      const hand = covered.shown[AutoMovieCoreBoneIndex[`${side}Hand`]]!;
      const knuckle = AutoMovieCoreVector3.add(
        shown, AutoMovieCoreQuaternion.rotateVector(hand.worldRotation, socket.point),
      );
      const target = targets[`${side}Arm`];
      const centre = AutoMovieCoreVector3.addScaled(
        target.point,
        AutoMovieCoreVector3.normalize(AutoMovieCoreVector3.subtract(target.point, target.bend)),
        AutoMovieCoreVector3.length(socket.point),
      );
      assert.ok(AutoMovieCoreVector3.distance(knuckle, centre) <= body.measure.forearmRadius,
        "the displayed fist stays inside its guard region after the wrist turns");
    }

    // A rigid motion: 90 degrees about +Y, then 1 m along +X.
    const there = motionActionContext(
      body,
      {},
      { at: { x: 1, y: 0, z: 0 }, yaw: 90 },
    );
    const moved = hold(there);
    const rigid = (p: IAutoMovieVector3): IAutoMovieVector3 => ({
      x: 1 + p.z,
      y: p.y,
      z: -p.x,
    });
    // Forward kinematics of the turned body in binary64: 1e-9 m.
    assert.ok([...wrists, ...elbows].every((bone): boolean =>
        vclose(
          position(moved.shown, bone),
          rigid(position(first.shown, bone)),
          1e-9,
        ),
      ), "the guard rides the body's rigid motion");

    const mirrored = hold(here, { lead: "right" });
    const reflect = (p: IAutoMovieVector3): IAutoMovieVector3 => ({
      x: -p.x,
      y: p.y,
      z: p.z,
    });
    // The fixture body is left-right symmetric to its recorded precision.
    assert.ok(vclose(position(mirrored.shown, "rightHand"), reflect(position(first.shown, "leftHand")), 1e-6) &&
        vclose(position(mirrored.shown, "leftHand"), reflect(position(first.shown, "rightHand")), 1e-6), "leading with the other hand mirrors the guard");

    const boxing = hold(here, { style: "boxing" });
    assert.ok(wrists.every((bone): boolean =>
        !vclose(position(boxing.shown, bone), position(first.shown, bone), 1e-6),
      ), "each style is its own place");

    const phases = clock(here);
    const forming = requireMotionValue(AutoMovieMotionHumanGuard.hold(here, {
      phases, start: "start", ready: "end", end: "end", sides: ["left"],
    }));
    const raised = forming.tracks[0]!;
    assert.ok(raised.type === "limb" && raised.weight !== undefined);
    assert.deepEqual(raised.weight.times, [0, phases.end]);
    assert.deepEqual(raised.position.times, [phases.end],
      "the entry supplies the starting arm and the guard fits at ready");
    const single = hold(here, { sides: ["left"] });
    const entry = bones.map(here.entry.pose);
    assert.deepEqual(single.motion.tracks.flatMap((track) =>
        track.type === "limb" ? [track.limb] : [],
      ), ["leftArm"], "holding one arm claims only that arm");
    assert.ok(vclose(position(single.shown, "leftHand"), position(first.shown, "leftHand"), 1e-9) &&
        vclose(position(single.shown, "rightHand"), position(entry, "rightHand"), 1e-9) &&
        vclose(position(single.shown, "rightLowerArm"), position(entry, "rightLowerArm"), 1e-9), "the other arm keeps its entry posture");
    assert.deepEqual([single.motion.events, single.motion.cues], [[], []], "holding emits no event or cue");

    const window: ReturnType<typeof readMotionFinding> = readMotionFinding(
      AutoMovieMotionHumanGuard.hold(here, { phases, start: "end", end: "start" }),
    );
    const arms: ReturnType<typeof readMotionFinding> = readMotionFinding(
      AutoMovieMotionHumanGuard.hold(here, { phases, start: "start", end: "end", sides: [] }),
    );
    assert.deepEqual([window.kind, window.axis, arms.kind, arms.axis], ["parameter", "to", "parameter", "sides"]);
  });
});

/**
 * The fighting stance forms from a square stance facing +Z with a left lead.
 *
 * Scenarios:
 *
 * 1. At the set event (0.6 s), the lead ankle stands the drawn stance length
 *    (`guard.stance.length`, shoulder widths) ahead of the rear. The ankles
 *    stand two hip half-widths apart across it.
 * 2. The body turns by the drawn turn (`guard.stance.turn`) so the lead
 *    shoulder is forward.
 * 3. The rear foot steps first and plants halfway through formation. The
 *    lead foot then steps, and both feet plant until the end.
 * 4. During the hold, the root dips half a bounce after set and returns after
 *    a whole one, at the drawn rate (`guard.bounce.rate`), while the ankles
 *    stay on their plants.
 * 5. Setting the stance before it starts forming refuses on the axis `to`.
 */
describe("guard take", () => {
  test("The fighting stance forms from a square stance facing +Z with a left lead", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const context = motionActionContext(body, {});
    const phases: IAutoMovieMotionHumanPhases<"start" | "end" | "form" | "set"> = requireMotionValue(AutoMovieMotionHumanPhases.sequenceResult(context, {
      phases: [
        { name: "form", length: 0.6, fixed: true, event: false },
        { name: "set", length: 1, fixed: true },
      ],
    }));
    function compose() {
      const motion: IAutoMovieMotionHumanPrepared = requireMotionValue(AutoMovieMotionHumanAuthoring.prepareResult(context, {
        phases,
        base: AutoMovieMotionHumanBase.entered(context, { phases }),
        parts: [
          requireMotionValue(AutoMovieMotionHumanGuard.take(context, {
            phases,
            start: "start",
            end: "set",
            lead: "left",
          })),
        ],
      }));
      const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
      return {
        motion,
        posture: (seconds: number): IAutoMovieMotionHumanPosture =>
          read(seconds, [], undefined, context.entry.posture),
      };
    }

    const { motion, posture } = compose();
    const set = 0.6;
    const half = 0.3;
    const end = 1.6;
    const setEvent = motion.events.find(({ name }) => name === "set");
    assert.ok(motion.events.length === 1 && setEvent !== undefined && nclose(setEvent.time, set, 1e-9), "the stance sets at the authored second");
    const planted = (part: "leftFoot" | "rightFoot", start: number, finish: number): boolean =>
      motion.contacts.some((contact) =>
        contact.part === part &&
        contact.kind === "plant" &&
        contact.support.kind === "ground" &&
        nclose(contact.start * motion.end, start, 1e-9) &&
        nclose(contact.end * motion.end, finish, 1e-9),
      );
    assert.ok(motion.contacts.length === 3 &&
        planted("leftFoot", 0, half) &&
        planted("rightFoot", half, end) &&
        planted("leftFoot", set, end), "the rear steps first, then both feet stay planted after set");

    const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
    const feet = body.poseResolution.prepareBones(["leftFoot", "rightFoot"]);
    function ankles(shown: IAutoMovieMotionHumanPosture): readonly [IAutoMovieVector3, IAutoMovieVector3] {
      const bones = feet.map(display(shown));
      return [
        bones[AutoMovieCoreBoneIndex.leftFoot]!.worldPosition,
        bones[AutoMovieCoreBoneIndex.rightFoot]!.worldPosition,
      ];
    }

    const drawn = (key: string): number => {
      const use = motion.variations.find((entry) => entry.key === key);
      assert.ok(use !== undefined, `the stance reports its ${key} draw`);
      return use.value;
    };
    const stood = posture(set);
    const [left, right] = ankles(stood);
    const apart = AutoMovieCoreVector3.subtract(left, right);
    // Closed-form placements in binary64: 1e-9 m.
    assert.ok(nclose(apart.z, 2 * drawn("guard.stance.length") * body.measure.shoulderHalfWidth, 1e-9) &&
        nclose(apart.x, 2 * body.measure.hipHalfWidth, 1e-9), "the lead ankle stands the stance's length ahead and two hip half-widths across");
    assert.ok(nclose(stood.yaw, -drawn("guard.stance.turn"), 1e-9), "the body turns by its drawn turn from the line, the lead shoulder forward");
    const period: number = 1 / drawn("guard.bounce.rate");
    const dipped = posture(set + period / 2);
    const returned = posture(set + period);
    assert.ok(dipped.root.y < stood.root.y - 1e-6 &&
        nclose(returned.root.y, stood.root.y, 1e-9), "the held root dips at half a bounce and is back after a whole one");
    assert.ok([dipped, returned].every((shown): boolean => {
        const [a, b] = ankles(shown);
        return vclose(a, left, AutoMovieCoreFilmTolerance.SLIP) &&
          vclose(b, right, AutoMovieCoreFilmTolerance.SLIP);
      }), "the planted ankles stay in place while the root bounces");
    const finding: ReturnType<typeof readMotionFinding> = readMotionFinding(AutoMovieMotionHumanGuard.take(
      context, { phases, start: "set", end: "start" },
    ));
    assert.deepEqual([finding.kind, finding.axis], ["parameter", "to"], "a stance set before it forms is refused");
  });
});
