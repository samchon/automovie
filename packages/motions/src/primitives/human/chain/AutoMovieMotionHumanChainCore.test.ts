import { AutoMovieCompiler } from "@automovie/compiler";
import { nclose } from "@automovie/config";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionPerformance,
  IAutoMoviePerformanceReader,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, onTestFinished, test } from "vitest";

import { analyticHuman } from "../../../internal/test/motions/analyticHuman";
import { AutoMovieMotionHumanLook } from "../authoring/gaze/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanChain } from "./AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "./AutoMovieMotionHumanChainCore";

const location: IAutoMovieCompilerLocation = {
  file: "AutoMovieMotionHumanChainCore.test.ts",
  line: 25,
  column: 5,
};

function hold(id: string, seconds: number): AutoMovieMotionHumanChainCore.IProps {
  return {
    id,
    location,
    name: "hold",
    law: {
      type: "human",
      timing: { type: "input" },
      base: { type: "entered", props: {} },
      parts: [],
      policy: {},
    },
    binding: {
      timing: { phases: [{ name: "hold", length: seconds, fixed: true }] },
    },
  };
}

/** What a template returns: no occurrence and no position. */
function play({ name, law, binding }: AutoMovieMotionHumanChainCore.IProps): IAutoMovieMotionHumanPlay {
  return { name, law, binding };
}

function prepare(
  ...tracks: readonly AutoMovieMotionHumanChainCore[]
): ReturnType<AutoMovieCompiler["motion"]["author"]["prepare"]> {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  onTestFinished(() => compiler.close());
  const performance: IAutoMovieMotionPerformance = {
    type: "performance",
    id: "holds",
    location,
    performers: tracks.map(({ subject, actions }: AutoMovieMotionHumanChainCore, index: number): IAutoMovieMotionPerformance.IPerformer => ({
      id: subject,
      location,
      source: {
        type: "spawn",
        subject: analyticHuman({ id: subject, location }),
        frame: {
          position: { x: index * 3, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      },
      actions,
    })),
  };
  return compiler.motion.author.prepare(performance);
}

function played(
  ...tracks: readonly AutoMovieMotionHumanChainCore[]
): readonly IAutoMoviePerformanceReader.IAction[] {
  const result: ReturnType<typeof prepare> = prepare(...tracks);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  return result.value.actions;
}

describe("Human action placement", () => {
  test("a delayed carrier takes its head movement with it", () => {
    const carrier: AutoMovieMotionHumanChainCore.IProps = hold("wait", 2);
    const gesture: AutoMovieMotionHumanChainCore.IProps = hold("nod", 1);
    const track: AutoMovieMotionHumanChainCore = AutoMovieMotionHumanChain.subject("a")
      .play({
        ...carrier,
        law: { ...carrier.law, policy: { yields: ["head"] } },
      })
      .over((overlay: AutoMovieMotionHumanChainCore) => overlay.play({
        ...gesture,
        name: "tilt",
        law: {
          ...gesture.law,
          parts: [{ type: "input", operation: "lookTilt", name: "head" }],
          policy: { overlay: true },
        },
        binding: {
          ...gesture.binding,
          operands: {
            head: AutoMovieMotionHumanLook.tilt({
              start: "start", end: "end", roll: 5, toward: "left",
              rise: 0.25, fall: 0.25, peak: 1,
            }),
          },
        },
      }))
      .sync(2);
    const [body, head]: readonly IAutoMoviePerformanceReader.IAction[] = played(track);
    assert.ok(body && head);
    assert.equal(head.overlay, "wait");
    assert.ok(nclose(body.entry, 2) && nclose(head.entry, 2));
    assert.ok(nclose(body.interval.end, 4) && nclose(head.interval.end, 3));
  });

  test("actions chained inside one overlay run in sequence, while separate overlays start together", () => {
    const carrier: AutoMovieMotionHumanChainCore.IProps = hold("ride", 4);
    const tilt = (id: string, seconds: number): AutoMovieMotionHumanChainCore.IProps => ({
      ...hold(id, seconds),
      name: "tilt",
      law: {
        ...hold(id, seconds).law,
        parts: [{ type: "input", operation: "lookTilt", name: "head" }],
        policy: { overlay: true },
      },
      binding: {
        timing: { phases: [{ name: "hold", length: seconds, fixed: true }] },
        operands: {
          head: AutoMovieMotionHumanLook.tilt({
            start: "start", end: "end", roll: 5, toward: "left",
            rise: 0.25, fall: 0.25, peak: 1,
          }),
        },
      },
    });
    const sequential: AutoMovieMotionHumanChainCore = AutoMovieMotionHumanChain.subject("a")
      .play({ ...carrier, law: { ...carrier.law, policy: { yields: ["head"] } } })
      .over((overlay: AutoMovieMotionHumanChainCore) =>
        overlay.play(tilt("first", 1)).play(tilt("second", 1.5)),
      )
      .sync(0.5);
    const [ride, first, second]: readonly IAutoMoviePerformanceReader.IAction[] = played(sequential);
    assert.ok(ride && first && second);
    assert.equal(first.overlay, "ride");
    assert.equal(second.overlay, "ride");
    assert.ok(nclose(first.entry, 0.5) && nclose(first.interval.end, 1.5));
    assert.ok(nclose(second.entry, 1.5) && nclose(second.interval.end, 3.0));

    const concurrent: AutoMovieMotionHumanChainCore = AutoMovieMotionHumanChain.subject("a")
      .play({ ...carrier, law: { ...carrier.law, policy: { yields: ["head"] } } })
      .over((overlay: AutoMovieMotionHumanChainCore) => overlay.play(hold("a1", 1)))
      .over((overlay: AutoMovieMotionHumanChainCore) => overlay.play(hold("a2", 1.5)))
      .sync(0.5);
    const [, a1, a2]: readonly IAutoMoviePerformanceReader.IAction[] = played(concurrent);
    assert.ok(a1 && a2);
    assert.ok(nclose(a1.entry, 0.5) && nclose(a2.entry, 0.5));
  });

  test("a share cut advances the next entry to the played exit", () => {
    const carrier: AutoMovieMotionHumanChainCore.IProps = hold("wait", 4);
    const next: AutoMovieMotionHumanChainCore.IProps = hold("again", 1);
    const cuts: NonNullable<typeof carrier.law.policy.interrupts> = {
      any: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0, blend: 0 }],
    };
    const track: AutoMovieMotionHumanChainCore = AutoMovieMotionHumanChain.subject("a")
      .play({ ...carrier, law: { ...carrier.law, policy: { interrupts: cuts } } })
      .until({ type: "share", ratio: 0.25 })
      .play({ ...next, law: { ...next.law, policy: { accepts: cuts } } });
    const [first, second]: readonly IAutoMoviePerformanceReader.IAction[] = played(track);
    assert.ok(first && second);
    assert.ok(nclose(first.interval.end, 1));
    assert.ok(nclose(second.entry, 1) && nclose(second.interval.end, 2));
  });

  test("independent uses of one hold retain their anchors and entry times", () => {
    const prefix: AutoMovieMotionHumanChainCore =
      AutoMovieMotionHumanChain.subject("a").play(hold("wait", 1));
    const chain: AutoMovieMotionHumanChainCore = prefix.play(hold("again", 1));
    for (const actions of [played(chain), played(chain)]) {
      assert.deepEqual(actions.map(({ action, program }) => [action, program]), [
        ["wait", "hold"],
        ["again", "hold"],
      ]);
      assert.ok(nclose(actions[0]!.entry, 0));
      assert.ok(nclose(actions[0]!.interval.end, 1));
      assert.ok(nclose(actions[1]!.entry, 1));
      assert.ok(nclose(actions[1]!.interval.end, 2));
    }
    assert.equal(played(prefix).length, 1);
  });

  test("duplicate occurrence ids refuse at the second placement", () => {
    const result: ReturnType<typeof prepare> = prepare(
      AutoMovieMotionHumanChain.subject("a")
        .play(hold("same", 1))
        .play(hold("same", 1)),
    );
    assert.equal(result.success, false);
    assert.ok(result.errors.some(({ kind, value }) =>
      kind === "duplicate" && value === "same"));
  });

  /**
   * A play carries only its name, law and binding; the track supplies the rest.
   *
   * Scenarios:
   *
   * 1. Two uses of one play and an overlay receive different names, and all take
   *    the position of the track.
   * 2. Another track waits for a named instant of the second use.
   * 3. A play without a position on a track without one is refused.
   */
  test("a track names and places the plays that state neither", () => {
    const still: IAutoMovieMotionHumanPlay = play(hold("", 1));
    const first: AutoMovieMotionHumanChainCore = AutoMovieMotionHumanChain.subject("a", location)
      .play(still)
      .over(still)
      .play(still);
    assert.deepEqual(first.actions.map(({ id, overlay }) => [id, overlay]), [
      ["hold#0", undefined],
      ["hold#1", "hold#0"],
      ["hold#2", undefined],
    ]);
    assert.ok(first.actions.every((action) => action.location === location));

    const second: AutoMovieMotionHumanChainCore = AutoMovieMotionHumanChain.subject("b", location)
      .play(still)
      .sync(first.at("end", 0.5));
    const waiting = played(first, second).find(({ performer }) => performer === "b");
    assert.ok(waiting && nclose(waiting.entry, 2.5));

    assert.throws(() => AutoMovieMotionHumanChain.subject("a").play(still), /State the location/);
  });

  /**
   * A shared act tells each role the key of the other.
   *
   * Scenarios:
   *
   * 1. Both occurrences carry the act's name and follow both prefixes.
   * 2. The keys handed to the act name those two occurrences.
   */
  test("a duet names both occurrences by the act and joins after both prefixes", () => {
    const still: IAutoMovieMotionHumanPlay = play(hold("", 1));
    let keys: readonly IAutoMovieMotionPerformance.IActionKey[] = [];
    const tracks = AutoMovieMotionHumanChain.duet("greet", [
      AutoMovieMotionHumanChain.subject("a", location).play(play(hold("", 2))),
      AutoMovieMotionHumanChain.subject("b", location).play(still),
    ], (first, second) => {
      keys = [first, second];
      return [still, still];
    });
    assert.deepEqual(keys, [
      { performer: "a", action: "greet" },
      { performer: "b", action: "greet" },
    ]);
    const roles = played(...tracks).filter(({ action }) => action === "greet");
    assert.deepEqual(roles.map(({ performer }) => performer), ["a", "b"]);
    assert.ok(roles.every(({ entry }) => nclose(entry, 2)));
  });

  /**
   * A production changes a returned play without copying its declaration.
   *
   * Scenarios:
   *
   * 1. A posture and a freed channel join the declaration, and the given play
   *    keeps its own parts and policy.
   * 2. A second change keeps the first.
   * 3. A changed play still compiles.
   * 4. The seconds of a cut are given to every rule that decays, in place of its own,
   *    and to no redirected one.
   */
  test("a changed play adds to the declaration and leaves the given play as it was", () => {
    const still: IAutoMovieMotionHumanPlay = play(hold("", 1));
    const tilted: IAutoMovieMotionHumanPlay = AutoMovieMotionHumanChain.modify(still, {
      posture: { angles: { head: [5, 0, 0] }, start: "start", end: "end" },
      keepFree: ["leftArm"],
    });
    assert.equal(still.law.parts.length, 0);
    assert.equal(still.law.policy.yields, undefined);
    assert.deepEqual(tilted.law.policy.yields, ["leftArm"]);

    const freed: IAutoMovieMotionHumanPlay = AutoMovieMotionHumanChain.modify(tilted, {
      posture: { angles: { neck: [5, 0, 0] }, start: "start", end: "end" },
      keepFree: ["leftArm", "leftHand"],
    });
    assert.deepEqual(freed.law.policy.yields, ["leftArm", "leftHand"]);
    assert.deepEqual(
      Object.values(freed.binding?.groups ?? {}).map((group) => group.map(({ type }) => type)),
      [["add"], ["add"]],
    );
    assert.equal(freed.law.parts.length, 2);
    assert.equal(played(AutoMovieMotionHumanChain.subject("a", location).play(freed)).length, 1);

    // The seconds of a cut reach every rule that decays, and no other.
    const decays = { window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 } as const;
    const redirects = { window: { start: 0, end: 1 }, kind: "redirect", entry: 0 } as const;
    const cut: IAutoMovieMotionHumanPlay = AutoMovieMotionHumanChain.modify({
      ...still,
      law: { ...still.law, policy: { ...still.law.policy, interrupts: { walk: [decays, redirects] } } },
      binding: { interrupts: { stand: [{ ...decays, blend: 1 }] } },
    }, { release: 0.3 });
    assert.deepEqual(cut.law.policy.interrupts, { walk: [{ ...decays, blend: 0.3 }, redirects] });
    assert.deepEqual(cut.binding?.interrupts, { stand: [{ ...decays, blend: 0.3 }] });

    // Whichever inputs a side rule picks carry the mirror and the repeats.
    const loop = {
      count: 3,
      closure: "spread",
      root: {
        heading: { motion: "stripped", origin: "preserveStart" },
        height: { motion: "stripped", origin: "preserveStart" },
        ground: { motion: "baked", origin: "preserveStart" },
      },
    } as const;
    const sided = { by: { type: "dominant", limb: "hand" }, left: {}, right: {} } as const;
    const image = AutoMovieMotionHumanChain.modify({ ...still, binding: { sided } }, { loop, mirror: true });
    assert.deepEqual(image.binding, {
      sided: { ...sided, left: { loop, mirror: true }, right: { loop, mirror: true } }, loop, mirror: true,
    });
  });

  test("both partners join after the later exit, including a delayed start", () => {
    const tracks: readonly AutoMovieMotionHumanChainCore[] =
      AutoMovieMotionHumanChain.together([
        {
          chain: AutoMovieMotionHumanChain.subject("a").play(hold("wait", 2)),
          playing: hold("meet", 1),
        },
        {
          chain: AutoMovieMotionHumanChain.subject("b")
            .play(hold("wait", 1))
            .sync(2),
          playing: hold("meet", 1),
        },
      ]);
    const meeting: readonly IAutoMoviePerformanceReader.IAction[] =
      played(...tracks).filter(({ action }) => action === "meet");
    assert.deepEqual(meeting.map(({ performer }) => performer), ["a", "b"]);
    for (const role of meeting) {
      assert.ok(nclose(role.entry, 3));
      assert.ok(nclose(role.interval.end, 4));
    }
  });
});
