import type {
  IAutoMovieMotionError,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedCuts,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { toHumanMotionError } from "../human-refusal-diagnostics/toHumanMotionError";
import { motionCompilerEntry } from "../test/motions/motionCompilerEntry";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { prepareHumanBaseWithTail } from "./prepareHumanBaseWithTail";
import { prepareHumanEnteredWithTail } from "./prepareHumanEnteredWithTail";

test("shared tails bind after their own base and preserve warnings across a refusal", async (): Promise<void> => {
  type Outcome = IAutoMovieMotionHumanAuthoring.IPartOutcome;
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry();
  const phases: IAutoMovieMotionHumanPhases<"start" | "hold" | "end"> =
    requireMotionValue(AutoMovieMotionHumanPhases.sequenceResult<"hold">(context, {
      phases: [{ name: "hold", length: 1, fixed: true, event: false }],
    }));
  const order: string[] = [];
  const entry: IAutoMovieMotionHumanActionContext = {
    ...context,
    get carrier(): IAutoMovieMotionHumanActionContext["carrier"] {
      order.push("entered");
      return context.carrier;
    },
  };
  function finding(axis: string, severity: "warning" | "error"): IAutoMovieMotionError {
    return toHumanMotionError({
      kind: "parameter", axis, value: 0, reason: "Short hold.", fix: "Hold longer.",
    }, 0, undefined, severity);
  }
  const earlier: IAutoMovieMotionError = finding("timing", "warning");
  const later: IAutoMovieMotionError = finding("tail", "warning");
  const failure: IAutoMovieMotionError = finding("reach", "error");
  for (const prepare of [prepareHumanBaseWithTail, prepareHumanEnteredWithTail]) {
    const entered: boolean = prepare === prepareHumanEnteredWithTail;
    for (const refuse of [false, true, false]) {
      order.length = 0;
      const cuts: IAutoMovieMotionHumanPreparedCuts = { any: [] };
      function* outcomes(): Generator<Outcome> {
        order.push("first");
        yield { success: true, value: prepareHumanPart({ events: [{ name: "touch", time: 0.25 }] }), warnings: [later] };
        order.push("second");
        if (refuse) yield { success: false, errors: [failure], value: null };
        else yield prepareHumanPart({ events: [{ name: "release", time: 0.75 }] });
      }
      const result: ReturnType<typeof prepare> = prepare<"hold">(entry, {
        clocks: [phases],
        get parts(): readonly Outcome[] {
          order.push("prepared");
          return [prepareHumanPart({})];
        },
        get tails(): readonly Iterable<Outcome>[] {
          order.push("tail");
          return [{ [Symbol.iterator]: outcomes }];
        },
        get interrupts(): IAutoMovieMotionHumanPreparedCuts {
          order.push("cuts");
          return cuts;
        },
        assemblyWarnings: [earlier],
        decisive: "release",
      });
      assert.deepEqual(order, [
        entered ? "entered" : "prepared", "tail", "first", "second", ...(refuse ? [] : ["cuts"]),
      ]);
      assert.equal(result.warnings?.length, 2);
      assert.equal(result.warnings?.[0], earlier);
      assert.equal(result.warnings?.[1], later);
      assert.equal(result.success, !refuse);
      assert.ok(result.value !== null);
      assert.deepEqual(result.value.events.map((event: IAutoMovieMotionEvent): string => event.name),
        refuse ? ["touch"] : ["touch", "release"]);
      if (result.success) {
        assert.equal(result.value.interrupts, cuts);
        assert.equal(result.value.decisive, "release");
      } else {
        assert.equal(result.errors[0], failure);
        assert.equal(result.value.decisive, undefined);
      }
    }
  }
});
