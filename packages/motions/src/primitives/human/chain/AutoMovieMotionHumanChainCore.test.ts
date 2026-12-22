import { AutoMovieCompiler } from "@automovie/compiler";
import { nclose } from "@automovie/config";
import type {
  IAutoMovieCompilerLocation,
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

function prepare(
  ...tracks: readonly AutoMovieMotionHumanChainCore[]
): ReturnType<AutoMovieCompiler["motion"]["prepare"]> {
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
  return compiler.motion.prepare(performance);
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
