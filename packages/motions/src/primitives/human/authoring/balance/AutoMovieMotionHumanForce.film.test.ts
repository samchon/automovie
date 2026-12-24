import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionHumanForce,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPlay,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { actingEvent, actingMoves } from "../../../../executable/cases/feature/actingCase";
import type { IMotionFeatureCase } from "../../../../executable/cases/feature/IMotionFeatureCase";
import type { IMotionFeaturePromise } from "../../../../executable/cases/feature/IMotionFeaturePromise";
import { AutoMovieMotionHumanEveryday } from "../../../../index";
import { here } from "../../../../internal/test/here";
import { humanBasePlay } from "../../../../internal/test/motions/humanBasePlay";
import { heldPose, motionSession } from "../../../../internal/test/motions/humanPerformance";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";
import { AutoMovieMotionHumanChain } from "../../chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanForce as Force } from "./AutoMovieMotionHumanForce";

const session = motionSession.file();
const location = here();
const SITE = AutoMovieGeometryFilmToleranceOperations.FILM_SITE;
const BODIES = ["m-average", "f-small"] as const;
const AHEAD = { x: 0, y: 0, z: 1 } as const;
const HIPS = { type: "joint", bone: "hips" } as const;

/** An answer lasts as long as the forces make it. */
function answered(props: Omit<IAutoMovieMotionHumanForce.IRespond<string>, "start" | "end" | "over">): IAutoMovieMotionHumanPlay {
  const body = Force.respond<string>({ start: "start", end: "end", ...props });
  return humanBasePlay(body, [{ name: "answer", event: false, length: { type: "operation", operation: body } }]);
}

function alone(name: string, body: string, play: IAutoMovieMotionHumanPlay, promises: readonly IMotionFeaturePromise[]): string[] {
  return playHumanOperand.feature({
    name: `force-${name}-${body}`, location, performers: [{ subject: "a", body }], promises,
    composition: AutoMovieMotionHumanChain.subject("a").play({ id: "act", location, ...play }),
  }, session);
}

/** Two people; `b` stands at a place, turned by some degrees, and plays its own part. */
function pair(
  name: string,
  bodies: readonly [string, string],
  at: Pick<IMotionFeatureCase.IPerformer, "at" | "yaw">,
  a: IAutoMovieMotionHumanPlay,
  b: IAutoMovieMotionHumanPlay,
  promises: readonly IMotionFeaturePromise[],
  forces?: IMotionFeatureCase["forces"],
): string[] {
  return playHumanOperand.feature({
    name: `force-${name}-${bodies.join("-")}`, location, promises, ...(forces === undefined ? {} : { forces }),
    performers: [{ subject: "a", body: bodies[0] }, { subject: "b", body: bodies[1], ...at }],
    composition: [
      AutoMovieMotionHumanChain.subject("a").play({ id: "act", location, ...a }),
      AutoMovieMotionHumanChain.subject("b").play({ id: "act", location, ...b }),
    ],
  }, session);
}

/** One operation over the standing body for a second. */
function over(operation: IAutoMovieMotionHumanOperand<string>): IAutoMovieMotionHumanPlay {
  return {
    name: operation.type,
    law: {
      type: "human", timing: { type: "input" }, base: { type: "entered", props: {} },
      parts: [{ type: "input", operation: operation.type, name: "force", over: ["base"] }], policy: {},
    },
    binding: {
      timing: { phases: [{ name: "act", length: 1, fixed: true }, { name: "done", length: 0.5, fixed: true }] },
      operands: { force: operation },
    },
  };
}

const PALM = { type: "site", site: "palmRight" } as const;

describe("forces between bodies in the film", () => {
  test("a push is swayed out over planted feet when it is small and stepped out when it is not", () => {
    for (const body of BODIES) {
      assert.deepEqual(alone("absorb", body, answered({ outcome: "absorb", push: { speed: 0.15 } }), [
        // Pushed from ahead, the body gives way behind until it stands again. Over a sole that bears no more than 0.1 m
        // behind the centre of mass it brakes by at most g / 1 m * 0.1 m, and 0.15 m/s then take 0.011 m to stop.
        { type: "travel", point: HIPS, from: actingEvent("start"), to: actingEvent("end"), along: AHEAD, minimum: -0.05, maximum: -0.01 },
        { type: "travel", point: HIPS, from: actingEvent("start"), to: actingEvent("end"), maximum: 0.05 },
        actingMoves("soleLeft", "start", "end", { maximum: SITE }), actingMoves("soleRight", "start", "end", { maximum: SITE }),
        { type: "end", base: "standing" },
      ]), [], body);
      assert.deepEqual(alone("step", body, answered({ outcome: "step", push: { speed: 0.8 } }), [
        { type: "order", instants: ["tipped", "caught", "end"].map(actingEvent) },
        { type: "travel", point: { type: "root" }, from: actingEvent("start"), to: actingEvent("end"), along: AHEAD, maximum: -0.1 },
        { type: "end", base: "standing" },
      ]), [], body);
    }
  });

  test("a push that no sway holds is refused as absorbed", () => {
    assert.notDeepEqual(alone("absorb-too-much", "m-average", answered({ outcome: "absorb", push: { speed: 3 } }), [{ type: "end", base: "standing" }]), []);
  });

  test("a hip goes under the partner's belly before a throw", () => {
    const enter = (on: "abdomen" | "crown") => over(Force.enter<string>({ partner: "b", fulcrum: "hipRight", on, start: "start", end: "done" }));
    for (const bodies of [["m-average", "f-small"], ["f-small", "m-average"]] as const)
      assert.deepEqual(pair("enter", bodies, { at: { x: 0, y: 0, z: -0.3 } }, enter("abdomen"), heldPose("stand", 1.5), [
        {
          type: "meet", a: { type: "region", subject: "a", region: "hipRight" }, b: { type: "region", subject: "b", region: "abdomen" },
          during: { type: "at", instants: [actingEvent("done")] },
        },
        actingMoves("soleLeft", "start", "end", { maximum: SITE }),
      ]), [], bodies.join());
    // No hip reaches the top of a standing head from planted feet.
    assert.notDeepEqual(pair("enter-out-of-reach", ["m-average", "m-average"], { at: { x: 0, y: 0, z: -0.3 } }, enter("crown"), heldPose("stand", 1.5), [
      { type: "end", base: "standing" },
    ]), []);
  });

  test("a drawn body goes over the thrower's hip and lands beyond them", () => {
    const thrown = Force.pivot<string>({ start: "start", end: "end", by: "b", fulcrum: "hipRight", on: "abdomen" });
    const thrower = AutoMovieMotionHumanEveryday.crouch({ depth: { type: "knee", degrees: 40 }, pitch: 45, descend: 0.3, hold: 1.2, ascend: 0.6 });
    const promises: readonly IMotionFeaturePromise[] = [
      { type: "order", instants: ["kuzushi", "release", "end"].map(actingEvent) },
      { type: "past", point: HIPS, of: { type: "root", subject: "b" }, along: AHEAD, during: { type: "at", instants: [actingEvent("end")] }, minimum: 0.3 },
      { type: "end", base: "lying" },
    ];
    const body = humanBasePlay(thrown, [{ name: "turn", event: false, length: { type: "operation", operation: thrown } }]);
    for (const bodies of [["m-average", "m-average"], ["f-small", "m-average"]] as const) {
      const draw = (size: number): IMotionFeatureCase["forces"] =>
        [{ kind: "impulse", subject: "a", at: "sternum", time: 0, impulse: { x: 0, y: 0, z: size } }];
      assert.deepEqual(pair("pivot", bodies, { at: { x: 0, y: 0, z: 0.35 } }, body, thrower, promises, draw(150)), [], bodies.join());
      assert.notDeepEqual(pair("pivot-undrawn", bodies, { at: { x: 0, y: 0, z: 0.35 } }, body, thrower, promises), [], bodies.join());
    }
  });

  test("a pull draws the partner along it, and one without newtons is just enough to break the stance", () => {
    const grip = { subject: "b", sites: ["palmRight"], at: PALM, direction: { x: 0, y: 0, z: -1 }, start: "start", end: "done" } as const;
    const drawn = Force.respond<string>({ start: "start", end: "end", outcome: "drawn" });
    const yielding = humanBasePlay(drawn, [{ name: "answer", event: false, length: { type: "operation", operation: drawn } }]);
    const b = (event: string): IMotionFeatureCase.IEvent => ({ type: "event", subject: "b", action: "act", event });
    for (const bodies of [["m-average", "f-small"], ["f-small", "m-average"]] as const)
      for (const [name, pull] of [["pull", Force.pull<string>({ ...grip, force: 120 })], ["unbalance", Force.unbalance<string>(grip)]] as const)
        assert.deepEqual(pair(name, bodies, { at: { x: 0, y: 0, z: 0.7 }, yaw: 180 }, over(pull), yielding, [
          { type: "order", instants: [b("start"), b("kuzushi")] },
          // The stance breaks as the measured pull ends, and not before.
          ...(name === "pull" ? [] : [{ type: "last", from: b("start"), to: b("kuzushi"), minimum: 0.95, maximum: 1.05 } satisfies IMotionFeaturePromise]),
          { type: "travel", point: { ...HIPS, subject: "b" }, from: b("start"), to: b("kuzushi"), along: AHEAD, maximum: -0.03 },
          // The one who pulls leans back against it.
          { type: "travel", point: { type: "joint", subject: "a", bone: "neck" }, from: actingEvent("start"), to: actingEvent("done"), along: AHEAD, maximum: -0.01 },
        ]), [], `${name} ${bodies.join()}`);
  });
});
