import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanTouch,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { motionHumanChannel } from "../action-channels/motionHumanChannel";
import { heldToolContext } from "../test/motions/heldToolContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { HUMAN_TOUCH_INTERRUPTS } from "./HUMAN_TOUCH_INTERRUPTS";
import { prepareHumanTouch } from "./prepareHumanTouch";

test("publishes a tool-tip tap over its carrier, the right hand keeping the tool throughout", async (): Promise<void> => {
  const fixture: heldToolContext.IFixture = await heldToolContext();
  const tap: IAutoMovieMotionHumanPrepared = requireMotionValue(prepareHumanTouch(tipTap(fixture)));

  // The tip arrives (`strokeStart`, also `ready`), taps, dwells from
  // `strokeEnd` and leaves at `relax`, in that order inside the act.
  const ready: number = at(tap.events, "strokeStart");
  const strokeEnd: number = at(tap.events, "strokeEnd");
  const relax: number = at(tap.events, "relax");
  assert.equal(at(tap.events, "ready"), ready);
  assert.ok(0 < ready && ready < strokeEnd && strokeEnd <= relax && relax < tap.end,
    `ready ${ready}, strokeEnd ${strokeEnd}, relax ${relax}, end ${tap.end}`);
  // No partner is touched, so no lowering leg precedes the strokes.
  assert.equal(tap.events.some((event: IAutoMovieMotionEvent): boolean => event.name === "lower"), false);

  // The right hand, whose tool's tip taps, grips it from start to end; the
  // left keeps its own, left untouched to its custody.
  assert.ok(fixture.grips(tap, "tool", "right"));
  assertLeftUntouched(tap);

  assert.equal(tap.family, "touch");
  assert.equal(tap.decisive, "strokeStart");
  assert.equal(tap.overlay, true);
  assert.equal(tap.interrupts, HUMAN_TOUCH_INTERRUPTS);
});

/**
 * A measured touch row fixes each repetition's seconds: the two taps last
 * twice the given 0.37 s between arrival and dwell, whatever the stroke's
 * paced length would be.
 */
test("strokes a measured touch row for its fixed seconds per repetition", async (): Promise<void> => {
  const fixture: heldToolContext.IFixture = await heldToolContext();
  const repetition: number = 0.37;
  const tap: IAutoMovieMotionHumanPrepared = requireMotionValue(prepareHumanTouch(tipTap(fixture), repetition));
  const stroked: number = at(tap.events, "strokeEnd") - at(tap.events, "strokeStart");
  assert.ok(Math.abs(stroked - 2 * repetition) < 1e-9, `stroked ${stroked}`);
});

/** Two taps of the right tool's tip on the world point at the surface, pointing up. */
function tipTap(
  fixture: heldToolContext.IFixture,
): IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanTouch.IParams> {
  return fixture.context<IAutoMovieMotionHumanTouch.IParams>({
    kind: "tap",
    prop: "tool",
    point: "tip",
    count: 2,
    target: {
      kind: "point",
      frame: "world",
      at: fixture.surface.transform.position,
      normal: { x: 0, y: 1, z: 0 },
    },
  });
}

/**
 * The left hand's tool stays with its entry custody: the act neither drives
 * the left arm or hand, nor touches, claims, holds, drives or launches the
 * left tool.
 */
function assertLeftUntouched(plan: IAutoMovieMotionHumanPrepared): void {
  assert.equal(plan.contacts.some(({ part }) => part === "leftHand"), false, "no left-hand contact");
  assert.equal(
    plan.tracks.some((track) =>
      (track.type === "limb" && track.limb === "leftArm") ||
      (track.type === "joint" && ["leftArm", "leftHand"].includes(motionHumanChannel(track.bone)))),
    false,
    "no left arm or hand drive",
  );
  assert.equal(plan.claims.some(({ entity }) => entity === "resting"), false, "no claim on the left tool");
  assert.equal(plan.holds.some((hold) => JSON.stringify(hold).includes("\"resting\"")), false, "no hold of the left tool");
  assert.equal(plan.drives.some(({ prop }) => prop === "resting"), false, "no drive of the left tool");
  assert.equal(plan.launches.some((launch) => JSON.stringify(launch).includes("\"resting\"")), false, "no launch of the left tool");
}

/** The time of the named event, which must be published once. */
function at(events: readonly IAutoMovieMotionEvent[], name: string): number {
  const found: IAutoMovieMotionEvent[] = events.filter(
    (event: IAutoMovieMotionEvent): boolean => event.name === name,
  );
  assert.equal(found.length, 1, `event ${name}`);
  return found[0]!.time;
}
