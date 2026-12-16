import { AutoMovieCoreTransform } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPutDown,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { motionHumanChannel } from "../action-channels/motionHumanChannel";
import { heldToolContext } from "../test/motions/heldToolContext";
import { motionActionContext } from "../test/motions/motionActionContext";
import { PUT_DOWN_CUTS } from "./PUT_DOWN_CUTS";
import { preparePutDownAction } from "./preparePutDownAction";
import { preparePutDownApertureAction } from "./preparePutDownApertureAction";

/**
 * A performer holding a tool in each hand sets the right one down 0.1 m below
 * and beyond its tip.
 *
 * 1. The tool is set down, then the fingers open over `grip.open` on their own
 *    clock, then the hand returns: `placed`, `release` and the end follow in
 *    that order, and the release trails the placement by `grip.open` exactly.
 * 2. The right hand grips the tool from the start to the placement and no
 *    later; the left hand keeps its own tool over the whole act; no prop is
 *    taken in hand.
 * 3. The act is decided at the placement, plays over another act, and carries
 *    the put-down's cut table, whose windows open at the published release.
 */
test("sets the right tool down and opens the hand over grip.open, the left hand keeping its own tool", async (): Promise<void> => {
  const fixture: heldToolContext.IFixture = await heldToolContext();
  const placed: ReturnType<typeof preparePutDownAction> = preparePutDownAction(putDown(fixture, "tool"));
  if (!placed.success) assert.fail(JSON.stringify(placed.errors));
  const plan: IAutoMovieMotionHumanPrepared = placed.value;

  const down: number = event(plan, "placed");
  const release: number = event(plan, "release");
  assert.ok(down > 0, "the hand carries before it sets down");
  assert.ok(Math.abs(release - down - used(plan, "grip.open")) < 1e-9, "the fingers open over grip.open");
  assert.ok(release < plan.end, "the hand returns after it opens");

  const rights: IAutoMovieMotionHumanPrepared["contacts"] = plan.contacts.filter(
    ({ part, kind }: IAutoMovieMotionHumanPrepared["contacts"][number]): boolean =>
      part === "rightHand" && kind === "grip",
  );
  assert.equal(rights.length, 1, "one right-hand grip");
  const grip: IAutoMovieMotionHumanPrepared["contacts"][number] = rights[0]!;
  assert.deepEqual(grip.support, { kind: "prop", subject: "tool" });
  assert.equal(grip.start, 0, "the entry's grip bears from the start");
  assert.ok(Math.abs(grip.end - down / plan.end) < 1e-9, "the grip ends at the placement");
  // The left hand keeps its tool, left untouched to its entry custody.
  assert.equal(plan.contacts.some(({ part }: IAutoMovieMotionHumanPrepared["contacts"][number]): boolean => part === "leftHand"), false, "no left-hand contact");
  assert.equal(
    plan.tracks.some((track: IAutoMovieMotionHumanPrepared["tracks"][number]): boolean =>
      (track.type === "limb" && track.limb === "leftArm") ||
      (track.type === "joint" && ["leftArm", "leftHand"].includes(motionHumanChannel(track.bone)))),
    false,
    "no left arm or hand drive",
  );
  assert.equal(plan.claims.some(({ entity }: IAutoMovieMotionHumanPrepared["claims"][number]): boolean => entity === "resting"), false, "no claim on the left tool");
  assert.equal(plan.drives.some(({ prop }: IAutoMovieMotionHumanPrepared["drives"][number]): boolean => prop === "resting"), false, "no drive of the left tool");
  assert.equal(plan.launches.some((launch: IAutoMovieMotionHumanPrepared["launches"][number]): boolean => JSON.stringify(launch).includes("\"resting\"")), false, "no launch of the left tool");
  assert.equal(plan.holds.length, 0, "nothing is taken in hand");

  assert.equal(plan.family, "putDown");
  assert.equal(plan.decisive, "placed");
  assert.equal(plan.overlay, true);
  assert.equal(plan.interrupts, PUT_DOWN_CUTS, "the shared cut table by identity");
});

/**
 * Setting down with the right hand a tool the left hand holds refuses on the
 * held prop and publishes no plan.
 */
test("refuses to set down with a hand a tool it does not hold", async (): Promise<void> => {
  const fixture: heldToolContext.IFixture = await heldToolContext();
  const refused: ReturnType<typeof preparePutDownAction> = preparePutDownAction(putDown(fixture, "resting"));
  assert.ok(!refused.success);
  assert.equal(refused.value, null);
  assert.equal("warnings" in refused, false);
  assert.deepEqual(
    refused.errors.map((error: IAutoMovieMotionError): unknown[] => [error.kind, error.axis, error.value]),
    [["affordance", "prop", "resting"]],
  );
});

test("passes the tool through the opening before seating and releasing it", async (): Promise<void> => {
  const fixture: heldToolContext.IFixture = await heldToolContext();
  const held: IAutoMovieMotionHumanActionContext = fixture.context({});
  const { x, y, z }: IAutoMovieVector3 = fixture.surface.transform.position;
  const receiver: IAutoMovieMotionHumanProp = {
    subject: "rack",
    fixed: true,
    frame: {
      position: { x, y: y - 0.1, z: z + 0.1 },
      rotation: fixture.surface.transform.rotation,
    },
    points: {},
    affordances: [
      { id: "seat", kind: "socket", frame: AutoMovieCoreTransform.identity(), extent: null },
      {
        id: "mouth", kind: "socket", extent: null,
        frame: { ...AutoMovieCoreTransform.identity(), translation: { x: 0, y: 0.02, z: 0 } },
      },
    ],
  };
  const params: IAutoMovieMotionHumanCustody.IPutDownAperture = {
    prop: "tool", onto: { prop: "rack", point: "seat", aperture: "mouth" },
  };
  const result: ReturnType<typeof preparePutDownApertureAction> =
    preparePutDownApertureAction(motionActionContext(held.body, params, {
      posture: held.entry.posture,
      holds: held.entry.holds,
      props: [held.prop("tool").prop, held.prop("resting").prop, receiver],
    }));
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  const plan: IAutoMovieMotionHumanPrepared = result.value;
  const down: number = event(plan, "placed");
  const opening: number = event(plan, "aperture");
  const release: number = event(plan, "release");
  assert.ok(opening > 0 && opening < down && down < release && release < plan.end);
  assert.ok(Math.abs(release - down - used(plan, "grip.open")) < 1e-9);
  assert.equal(plan.decisive, "placed");
  assert.equal(plan.interrupts, PUT_DOWN_CUTS);
  assert.equal(plan.overlay, true);
  assert.equal(plan.family, "putDown");
});

test("reports missing aperture sites once in route order before releasing the tool", async (): Promise<void> => {
  const fixture: heldToolContext.IFixture = await heldToolContext();
  const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCustody.IPutDownAperture> =
    fixture.context<IAutoMovieMotionHumanCustody.IPutDownAperture>({
      prop: "tool",
      onto: {
        prop: "resting",
        point: "seat",
        aperture: "mouth",
        approach: ["tip", "outer"],
        insertion: ["mouth", "inner"],
      },
    });
  const result: ReturnType<typeof preparePutDownApertureAction> =
    preparePutDownApertureAction(context);
  assert.ok(!result.success);
  assert.equal(result.value, null);
  assert.deepEqual(result.warnings, []);
  assert.deepEqual(
    result.errors.map((error: IAutoMovieMotionError): unknown[] => [
      error.kind, error.axis, error.value, error.location?.filmTime,
    ]),
    [
      ["affordance", "target.site", "seat", 0],
      ["affordance", "target.site", "mouth", 0],
      ["affordance", "target.site", "outer", 0],
      ["affordance", "target.site", "inner", 0],
    ],
  );
});

/** The right hand's placement of a prop 0.1 m below and beyond the right tool's tip. */
function putDown(
  fixture: heldToolContext.IFixture,
  prop: string,
): IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPutDown.IParams> {
  const { x, y, z }: IAutoMovieVector3 = fixture.surface.transform.position;
  return fixture.context<IAutoMovieMotionHumanPutDown.IParams>({
    prop,
    hand: "right",
    to: { x, y: y - 0.1, z: z + 0.1 },
  });
}

/** The second of a named instant the plan publishes. */
function event(plan: IAutoMovieMotionHumanPrepared, name: string): number {
  const found: IAutoMovieMotionEvent | undefined = plan.events.find(
    (e: IAutoMovieMotionEvent): boolean => e.name === name,
  );
  assert.ok(found !== undefined, `publishes ${name}`);
  return found.time;
}

/** The value a plan reports it read for a defaults key. */
function used(plan: IAutoMovieMotionHumanPrepared, key: string): number {
  const found: IAutoMovieMotionHumanPrepared["defaults"][number] | undefined = plan.defaults.find(
    (use: IAutoMovieMotionHumanPrepared["defaults"][number]): boolean => use.key === key,
  );
  assert.ok(found !== undefined && typeof found.value === "number", `reports ${key}`);
  return found.value;
}
