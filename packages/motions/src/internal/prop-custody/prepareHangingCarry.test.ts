import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPartCustodyCarry,
  IAutoMovieMotionHumanPartReachArm,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { prepareHangingCarry } from "./prepareHangingCarry";

type Instant = "start" | "settle" | "settled" | "end";

/** The hands, left first. */
const SIDES: AutoMovieHumanSide[] = ["left", "right"];

/** A standing context and its bound settle clock. */
interface IPrepared {
  context: IAutoMovieMotionHumanActionContext;
  phases: IAutoMovieMotionHumanPhases<Instant>;
}

test("a hanging carry without a loaded hand keeps the bound clock and its policy over the entered support", async (): Promise<void> => {
  const { context, phases }: IPrepared = await prepare();
  const prepared: IAutoMovieMotionHumanPrepared =
    requireMotionValue(prepareHangingCarry(context, { clocks: [phases], groups: [[]] }));
  assert.equal(prepared.end, phases.end);
  assert.equal(prepared.overlay, true);
  assert.equal(prepared.decisive, "settled");
  assert.deepEqual(prepared.interrupts, {});
});

test("a hanging carry keeps the caller's own cut table", async (): Promise<void> => {
  const { context, phases }: IPrepared = await prepare();
  const interrupts: IAutoMovieMotionHumanPrepared["interrupts"] = {
    any: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 }],
  };
  const prepared: IAutoMovieMotionHumanPrepared = requireMotionValue(
    prepareHangingCarry(context, { clocks: [phases], groups: [[]], interrupts }),
  );
  assert.equal(prepared.interrupts, interrupts);
});

test("each hand's reach is read before its custody, hand by hand", async (): Promise<void> => {
  const { context, phases }: IPrepared = await prepare();
  const reads: string[] = [];
  prepareHangingCarry(context, {
    clocks: [phases],
    groups: [SIDES.flatMap(
      (side: AutoMovieHumanSide): IAutoMovieMotionHumanOperand<Instant>[] => rows(side, reads),
    )],
  });
  assert.deepEqual(
    reads.filter((read: string, index: number): boolean => reads.indexOf(read) === index),
    ["reach:left", "carry:left", "reach:right", "carry:right"],
  );
});

test("a hand bound without its custody is refused", async (): Promise<void> => {
  const { context, phases }: IPrepared = await prepare();
  const reads: string[] = [];
  const refused: ReturnType<typeof prepareHangingCarry> = prepareHangingCarry(context, {
    clocks: [phases],
    groups: [rows("left", reads).slice(0, 1)],
  });
  assert.ok(!refused.success);
});

async function prepare(): Promise<IPrepared> {
  const context: IAutoMovieMotionHumanActionContext =
    motionActionContext(await humanFixtureBody("m-average"), {});
  const phases: IAutoMovieMotionHumanPhases<Instant> =
    requireMotionValue(AutoMovieMotionHumanPhases.sequenceResult(context, {
      phases: [
        { name: "settle", length: 0.5, fixed: true, event: false },
        { name: "settled", length: 1, fixed: true },
      ],
    }));
  return { context, phases };
}

function rows(side: AutoMovieHumanSide, reads: string[]): IAutoMovieMotionHumanOperand<Instant>[] {
  return [
    {
      type: "reachArm",
      get props(): IAutoMovieMotionHumanPartReachArm<Instant>["props"] {
        reads.push(`reach:${side}`);
        return { side, stages: [], recourse: [] };
      },
    },
    {
      type: "custodyCarry",
      get props(): IAutoMovieMotionHumanPartCustodyCarry<Instant>["props"] {
        reads.push(`carry:${side}`);
        return { prop: `${side}-load`, sides: [side], start: "start", end: "end" };
      },
    },
  ];
}
