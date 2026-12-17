import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanTrunk,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { readMotionFinding } from "../test/motions/readMotionFinding";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import { HUMAN_MOTION_AUDIT_LIMITS } from "../human-motion-verdict/HUMAN_MOTION_AUDIT_LIMITS";
import { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanFoot } from "../../primitives/human/authoring/foot/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanLimits } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanLimits";
import { AutoMovieMotionHumanEvaluator } from "../../primitives/human/perform/AutoMovieMotionHumanEvaluator";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { prepareAuthoredHumanTrunkCrouch } from "./prepareAuthoredHumanTrunkCrouch";

type ICrouchProps = Omit<IAutoMovieMotionHumanTrunk.ICrouch<IAutoMovieMotionHumanPhases.Instant>, "phases" | "start" | "end">;

describe("prepareAuthoredHumanTrunkCrouch", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
  const phases: IAutoMovieMotionHumanPhases = requireMotionValue(AutoMovieMotionHumanPhases.of(context, {
    approach: 0.6,
    hold: 0.5,
    release: 0.4,
  }));
  function crouch(props: ICrouchProps): ReturnType<typeof prepareAuthoredHumanTrunkCrouch> {
    return prepareAuthoredHumanTrunkCrouch(context, { phases, start: "start", end: "end", ...props });
  }
  function refusal(props: ICrouchProps): ReturnType<typeof readMotionFinding> | null {
    const result: ReturnType<typeof crouch> = crouch(props);
    if (result.success) return null;
    assert.equal(result.value, null);
    return readMotionFinding(result);
  }

  test("refuses a negative metric depth or inclination and admits zero", () => {
    const depth: ReturnType<typeof refusal> = refusal({ depth: -0.01, pitch: 0 });
    assert.equal(depth?.axis, "depth");
    assert.equal(depth?.value, -0.01);
    const pitch: ReturnType<typeof refusal> = refusal({ depth: 0.1, pitch: -1 });
    assert.equal(pitch?.axis, "pitch");
    assert.equal(pitch?.value, -1);
    assert.equal(refusal({ depth: 0, pitch: 0 }), null);
  });

  test("refuses a knee depth with a travel back, which places the hips by the legs alone", () => {
    assert.equal(refusal({ depth: { type: "knee", degrees: 60 }, pitch: 0, back: 0.05 })?.axis, "back");
  });

  test("holds a metre-depth crouch after its rise on an entered standing base", (): void => {
    const rise: number = phases.time("contact");
    const part: IAutoMovieMotionHumanPreparedPart = requireMotionValue(
      crouch({ depth: 0.1, pitch: 7, rise, fall: 0 }),
    );
    const read: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
      AutoMovieMotionHumanEvaluator.prepareRead(
        body,
        requireMotionValue(AutoMovieMotionHumanAuthoring.prepareResult(context, {
          phases,
          base: AutoMovieMotionHumanBase.enteredStanding(context, { phases }),
          parts: [part],
        })),
      );
    function hipHeight(seconds: number): number {
      const posture: ReturnType<typeof read> = read(seconds, [], undefined, context.entry.posture);
      const offset: ReturnType<typeof AutoMovieCoreQuaternion.rotateVector> =
        AutoMovieCoreQuaternion.rotateVector(
          humanPostureHeading(posture),
          body.rest[AutoMovieCoreBoneIndex.hips]!,
        );
      return posture.root.y + offset.y;
    }
    const descent: number = hipHeight(0) - hipHeight((rise + phases.end) / 2);
    assert.ok(Math.abs(descent - 0.1) <= 1e-9, `hip descent ${descent} m`);
  });

  test("keeps the leg tracks of the planted legs only", () => {
    const part: IAutoMovieMotionHumanPreparedPart = requireMotionValue(crouch({ depth: 0.15, pitch: 10, legs: ["left"] }));
    const limbs: readonly string[] = part.tracks.flatMap((track) => (track.type === "limb" ? [track.limb] : []));
    assert.ok(limbs.includes("leftLeg"));
    assert.ok(!limbs.includes("rightLeg"));
  });

  test("publishes a metric crouch's planted feet as ground plants over the influence window", () => {
    const part: IAutoMovieMotionHumanPreparedPart = requireMotionValue(crouch({ depth: 0.15, pitch: 0, legs: ["left"] }));
    const parts: readonly string[] = part.contacts.map((contact) => contact.part);
    // The default context plants both feet on the ground; only the crouch's leg is published.
    assert.deepEqual(parts, ["leftFoot"]);
    for (const contact of part.contacts) assert.ok(0 <= contact.start && contact.start < contact.end && contact.end <= 1);
  });

  test("publishes a knee depth's planted feet as plants over the influence window too", () => {
    // A knee depth writes both leg tracks, which release the stand's plants;
    // the crouch states them again, so the feet keep bearing (#4997).
    const part: IAutoMovieMotionHumanPreparedPart = requireMotionValue(crouch({ depth: { type: "knee", degrees: 60 }, pitch: 0 }));
    assert.deepEqual(part.contacts.map((contact) => contact.part).sort(), ["leftFoot", "rightFoot"]);
    for (const contact of part.contacts) assert.ok(0 <= contact.start && contact.start < contact.end && contact.end <= 1);
  });

  const display: ReturnType<typeof motionActionContext.prepareDisplay> = motionActionContext.prepareDisplay(body);
  const standing: IAutoMovieResolvedBones = display(context.entry.posture).bones;
  const sides: readonly AutoMovieHumanSide[] = ["left", "right"];

  /** The displayed bones at a crouch's lowest, held from `contact` to the end. */
  function lowest(props: ICrouchProps): IAutoMovieResolvedBones {
    const rise: number = phases.time("contact");
    const part: IAutoMovieMotionHumanPreparedPart = requireMotionValue(crouch({ ...props, rise, fall: 0 }));
    const read: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
      AutoMovieMotionHumanEvaluator.prepareRead(body, requireMotionValue(AutoMovieMotionHumanAuthoring.prepareResult(context, {
        phases,
        base: AutoMovieMotionHumanBase.enteredStanding(context, { phases }),
        parts: [part],
      })));
    return display(read((rise + phases.end) / 2, [], undefined, context.entry.posture)).bones;
  }

  /** How far any displayed sole point has left its standing height, metres. */
  function tipped(bones: IAutoMovieResolvedBones): number {
    return Math.max(...sides.flatMap((side: AutoMovieHumanSide): number[] => {
      const sockets: ReturnType<typeof AutoMovieMotionHumanFoot.prepareDisplayedSockets> =
        AutoMovieMotionHumanFoot.prepareDisplayedSockets(body, side);
      const before: ReturnType<typeof sockets> = sockets(standing);
      return sockets(bones).map((socket, i: number): number => Math.abs(socket.point.y - before[i]!.point.y));
    }));
  }

  /**
   * A displayed leg segment's tilt toward its standing foot's heel-to-toe
   * line, degrees: the shank's from the vertical over the ankle, or the
   * thigh's from straight down under the hip joint.
   */
  function tilt(bones: IAutoMovieResolvedBones, side: AutoMovieHumanSide, joint: "Foot" | "UpperLeg"): number {
    const [heel, , toe] = AutoMovieMotionHumanFoot.prepareDisplayedSockets(body, side)(standing);
    const forward: IAutoMovieVector3 = AutoMovieCoreVector3.normalize({ x: toe!.point.x - heel!.point.x, y: 0, z: toe!.point.z - heel!.point.z });
    const segment: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      bones[AutoMovieCoreBoneIndex[`${side}LowerLeg`]]!.worldPosition,
      bones[AutoMovieCoreBoneIndex[`${side}${joint}`]]!.worldPosition,
    );
    const vertical: number = joint === "Foot" ? segment.y : -segment.y;
    return (Math.atan2(AutoMovieCoreVector3.dot(segment, forward), vertical) * 180) / Math.PI;
  }

  test("refuses a metre depth straight down past the planted ankles' dorsiflexion and holds the flat feet at the deepest it reports", () => {
    // The loaded ankle's range (Konor et al. 2012) bounds a shank over a flat foot.
    const dorsiflexion: number | null = AutoMovieMotionHumanLimits.limit({ bone: "leftFoot", motion: "flexion" });
    assert.ok(dorsiflexion !== null);
    const deep: ReturnType<typeof refusal> = refusal({ depth: 0.4, pitch: 0, back: 0 });
    assert.ok(deep !== null && deep.kind === "parameter" && deep.axis === "depth", "a 40 cm upright crouch is refused on depth");
    assert.equal(deep.value, 0.4);
    assert.match(deep.reason, /the planted (left|right) ankle past its range/);
    assert.ok(deep.feasible?.kind === "range" && deep.feasible.maximum !== null && deep.feasible.maximum > 0);
    const maximum: number = deep.feasible.maximum;
    assert.ok(maximum < 0.4, `the deepest crouch is ${maximum} m`);
    // At the deepest depth the shank stands at the ankle's limit while the
    // projection has not yet tipped either foot; 1 cm deeper is refused.
    const bones: IAutoMovieResolvedBones = lowest({ depth: maximum, pitch: 0, back: 0 });
    const shank: number = Math.max(...sides.map((side: AutoMovieHumanSide): number => tilt(bones, side, "Foot")));
    assert.ok(Math.abs(shank - dorsiflexion) <= 0.5, `the deepest crouch's shank tilts ${shank} degrees`);
    assert.ok(tipped(bones) <= AutoMovieCoreFilmTolerance.REFINEMENT, `a sole point moved ${tipped(bones)} m`);
    assert.equal(refusal({ depth: maximum + 0.01, pitch: 0, back: 0 })?.axis, "depth");
  });

  test("moves the hips back by the least retreat that keeps the planted ankles in range when no travel back is stated", () => {
    const dorsiflexion: number | null = AutoMovieMotionHumanLimits.limit({ bone: "leftFoot", motion: "flexion" });
    assert.ok(dorsiflexion !== null);
    const straight: ReturnType<typeof refusal> = refusal({ depth: 0.4, pitch: 0, back: 0 });
    assert.ok(straight?.feasible?.kind === "range" && straight.feasible.maximum !== null);
    const maximum: number = straight.feasible.maximum;
    // Within the straight crouch's depth, the unstated retreat is none.
    assert.deepEqual(
      lowest({ depth: maximum - 0.02, pitch: 0 }),
      lowest({ depth: maximum - 0.02, pitch: 0, back: 0 }),
    );
    // The 40 cm upright crouch refused straight down is admitted: the hips
    // retreat until the shank stands at the ankle's limit, the feet flat
    // where they were planted.
    const depth: number = 0.4;
    assert.equal(refusal({ depth, pitch: 0 }), null);
    const bones: IAutoMovieResolvedBones = lowest({ depth, pitch: 0 });
    const shank: number = Math.max(...sides.map((side: AutoMovieHumanSide): number => tilt(bones, side, "Foot")));
    assert.ok(Math.abs(shank - dorsiflexion) <= 0.5, `the retreated crouch's shank tilts ${shank} degrees`);
    assert.ok(tipped(bones) <= AutoMovieCoreFilmTolerance.REFINEMENT, `a sole point moved ${tipped(bones)} m`);
    // The retreat is the least: 2 mm less, stated, leaves an ankle past its range.
    const pelvis: number = AutoMovieCoreBoneIndex.hips;
    const retreat: number = Math.hypot(
      standing[pelvis]!.worldPosition.x - bones[pelvis]!.worldPosition.x,
      standing[pelvis]!.worldPosition.z - bones[pelvis]!.worldPosition.z,
    );
    assert.ok(retreat > 0, "the hips stay over the feet");
    const short: ReturnType<typeof refusal> = refusal({ depth, pitch: 0, back: retreat - 0.002 });
    assert.equal(short?.axis, "depth");
    assert.match(short?.reason ?? "", /the planted (left|right) ankle past its range/);
  });

  test("retreats hips sunk below the knee at the ankle's limit and admits the deepest depth it reports, refusing a centimetre past it", () => {
    // Hips below the knee that the shank's limit places clear the ankle's
    // bound only once behind it by a thigh's length, not on leaving the
    // thigh's sphere about it.
    const deep: ReturnType<typeof refusal> = refusal({ depth: 0.7, pitch: 0 });
    assert.ok(deep !== null && deep.kind === "parameter" && deep.axis === "depth", "a 70 cm upright crouch is refused on depth");
    assert.doesNotMatch(deep.reason, /ankle/);
    assert.ok(deep.feasible?.kind === "range" && deep.feasible.maximum !== null);
    const maximum: number = deep.feasible.maximum;
    assert.ok(0.4 < maximum && maximum < 0.7, `the deepest crouch is ${maximum} m`);
    for (const depth of [(0.4 + maximum) / 2, maximum])
      assert.equal(refusal({ depth, pitch: 0 }), null, `a ${depth} m crouch is refused`);
    // A centimetre deeper, with the retreat that depth takes, is refused on
    // the same bound.
    const past: ReturnType<typeof refusal> = refusal({ depth: maximum + 0.01, pitch: 0 });
    assert.ok(past !== null && past.axis === "depth", `a ${maximum + 0.01} m crouch is admitted`);
    assert.ok(
      past.feasible?.kind === "range" &&
        past.feasible.maximum !== null &&
        Math.abs(past.feasible.maximum - maximum) <= AutoMovieCoreFilmTolerance.REFINEMENT,
      `a ${maximum + 0.01} m crouch reports ${JSON.stringify(past.feasible)}`,
    );
  });

  test("stops a crouch whose hips move back where the thighs reach the hips' flexion", () => {
    // The AAOS hip flexion maximum bounds a thigh under a level pelvis.
    const flexion: number | null = AutoMovieMotionHumanLimits.limit({ bone: "leftUpperLeg", motion: "flexion" });
    assert.ok(flexion !== null);
    const back: number = 0.25;
    const deep: ReturnType<typeof refusal> = refusal({ depth: 0.8, pitch: 0, back });
    assert.ok(deep !== null && deep.kind === "parameter" && deep.axis === "depth", "an 80 cm crouch is refused on depth");
    assert.match(deep.reason, /the planted (left|right) hip past its range/);
    assert.ok(deep.feasible?.kind === "range" && deep.feasible.maximum !== null && deep.feasible.maximum > 0);
    const bones: IAutoMovieResolvedBones = lowest({ depth: deep.feasible.maximum, pitch: 0, back });
    const thigh: number = Math.max(...sides.map((side: AutoMovieHumanSide): number => tilt(bones, side, "UpperLeg")));
    assert.ok(Math.abs(thigh - flexion) <= 0.5, `the deepest crouch's thigh flexes ${thigh} degrees`);
    // The room reads each leg in its foot's sagittal plane, which leaves the
    // sideways slant of a leg whose hips sit back a millimetre's residual at
    // the hip's bound; the planted foot stays within the audit's slip.
    assert.ok(tipped(bones) <= HUMAN_MOTION_AUDIT_LIMITS.slip, `a sole point moved ${tipped(bones)} m`);
  });
});
