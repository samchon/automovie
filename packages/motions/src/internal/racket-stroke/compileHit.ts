import type { IAutoMovieMotionHumanPart } from "@automovie/interface";

import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/**
 * Select the implement hit lowered for its trunk lead and admitted turns.
 *
 * Each holds the bound entered stance, prepared once for every crouch trial,
 * and fits the optional crouch or lean over it. Admitted turns fit in order
 * over both. The strike follows over all of them, then the second hand grips
 * over the strike, the lead hand keeps the implement once the grip holds and
 * the ball is struck from the gripped implement once it is kept. A refusal
 * publishes the parts through it and suppresses the rest under the
 * occurrence's family. A refused turn admission is the second bound part and
 * follows the lead. Operands are the lead, the turns, the strike, the grip,
 * the carry and the ball strike, each when present.
 */
export function compileHit(): (
  lead: "trunkCrouch" | "trunkLean" | undefined,
  turns: number | undefined,
) => ReturnType<typeof AutoMovieMotionCompiler.human<string>> {
  type Prepare = ReturnType<typeof AutoMovieMotionCompiler.human<string>>;
  const hits: Map<string, Prepare> = new Map();
  return function select(
    lead: "trunkCrouch" | "trunkLean" | undefined,
    turns: number | undefined,
  ): Prepare {
    const key: string = `${lead ?? ""}:${turns ?? ""}`;
    const hit: Prepare = hits.get(key) ??
      prepareBuiltinMotion<string>((): Prepare => lower(lead, turns));
    hits.set(key, hit);
    return hit;
  };

  function lower(
    lead: "trunkCrouch" | "trunkLean" | undefined,
    turns: number | undefined,
  ): Prepare {
    const parts: IAutoMovieMotionHumanPart<string>[] = [];
    let index: number = 0;
    // A part's slot is its position after the base.
    const under: number[] = [0];
    if (lead !== undefined) {
      parts.push({ type: "input", operation: lead, index: index++, over: [0] });
      under.push(parts.length);
    }
    if (turns === undefined) parts.push({
      type: "prepared", index: 1,
      ...(lead !== undefined && { requires: [1] }),
    });
    else {
      const fitted: number[] = [...under];
      for (let turn: number = 0; turn < turns; ++turn) {
        parts.push({
          type: "input",
          operation: "trunkTurn",
          index: index++,
          over: under,
          ...(turn === 0 ? {} : { requires: [parts.length] }),
        });
        fitted.push(parts.length);
      }
      const strike: number = parts.length + 1;
      parts.push(
        {
          type: "input",
          operation: "reachStrike",
          index: index++,
          over: fitted,
        },
        {
          type: "input",
          operation: "gripOn",
          index: index++,
          over: [...fitted, strike],
        },
        {
          type: "input",
          operation: "custodyCarry",
          index: index++,
          requires: [strike + 1],
        },
        {
          type: "input",
          operation: "custodyStrike",
          index: index++,
          over: [...fitted, strike, strike + 1],
          requires: [strike + 2],
        },
      );
    }
    return AutoMovieMotionCompiler.human<string>({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "prepared", index: 0 },
      parts,
      policy: {
        decisive: "impact",
        interrupts: defineHumanCuts({
          rows: [{ target: "stand", window: "fromRelax", blend: "deliberate" }],
        }),
      },
    });
  }
}
