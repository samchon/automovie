import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanTrunk,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { captureRefusal } from "../../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareAuthoredHumanTrunkCrouch } from "./prepareAuthoredHumanTrunkCrouch";

type ICrouchProps = Omit<IAutoMovieMotionHumanTrunk.ICrouch<IAutoMovieMotionHumanPhases.Instant>, "phases" | "start" | "end">;

describe("prepareAuthoredHumanTrunkCrouch", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
  const phases: IAutoMovieMotionHumanPhases = AutoMovieMotionHumanPhases.of(context, {
    approach: 0.6,
    hold: 0.5,
    release: 0.4,
  });
  const crouch = (props: ICrouchProps): IAutoMovieMotionHumanPreparedPart =>
    prepareAuthoredHumanTrunkCrouch(context, { phases, start: "start", end: "end", ...props });
  const refusal = (props: ICrouchProps): AutoMovieMotionHumanRefusal | null =>
    captureRefusal(AutoMovieMotionHumanRefusal, () => crouch(props));

  test("refuses a negative metric depth or inclination and admits zero", () => {
    const depth = refusal({ depth: -0.01, pitch: 0 });
    assert.equal(depth?.axis, "depth");
    assert.equal(depth?.value, -0.01);
    const pitch = refusal({ depth: 0.1, pitch: -1 });
    assert.equal(pitch?.axis, "pitch");
    assert.equal(pitch?.value, -1);
    assert.equal(refusal({ depth: 0, pitch: 0 }), null);
  });

  test("refuses a knee depth with a travel back, which places the hips by the legs alone", () => {
    assert.equal(refusal({ depth: { type: "knee", degrees: 60 }, pitch: 0, back: 0.05 })?.axis, "back");
  });

  test("keeps the leg tracks of the planted legs only", () => {
    const part: IAutoMovieMotionHumanPreparedPart = crouch({ depth: 0.15, pitch: 10, legs: ["left"] });
    const limbs: readonly string[] = part.tracks.flatMap((track) => (track.type === "limb" ? [track.limb] : []));
    assert.ok(limbs.includes("leftLeg"));
    assert.ok(!limbs.includes("rightLeg"));
  });

  test("publishes a metric crouch's planted feet as ground plants over the influence window", () => {
    const part: IAutoMovieMotionHumanPreparedPart = crouch({ depth: 0.15, pitch: 0, legs: ["left"] });
    const parts: readonly string[] = part.contacts.map((contact) => contact.part);
    // The default context plants both feet on the ground; only the crouch's leg is published.
    assert.deepEqual(parts, ["leftFoot"]);
    for (const contact of part.contacts) assert.ok(0 <= contact.start && contact.start < contact.end && contact.end <= 1);
  });

  test("publishes no plant for a knee depth", () => {
    assert.deepEqual(crouch({ depth: { type: "knee", degrees: 60 }, pitch: 0 }).contacts, []);
  });
});
