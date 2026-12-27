import assert from "node:assert/strict";

import type { IMotionWorkload } from "../IMotionWorkload.ts";
import { digest } from "./digest.ts";
import { keptBytes } from "./keptBytes.ts";
import { measure } from "./measure.ts";
import { sessionCounts } from "./sessionCounts.ts";

/** The loose-site change alone, including its two test inputs. */
export const LOOSE_OVERLAY: readonly string[] = [
  "packages/geometry/src/internal/loose-site/ILooseSiteTurns.ts",
  "packages/geometry/src/internal/loose-site/fitLooseSurface.ts",
  "packages/geometry/src/internal/loose-site/placeLooseSite.ts",
  "packages/geometry/src/internal/loose-site/sumPoints.ts",
  "packages/geometry/src/internal/loose-site/turnLooseCord.ts",
  "packages/geometry/src/internal/loose-site/turnLooseSite.ts",
  "packages/geometry/src/internal/loose-site/turningSpeedOfFit.ts",
  "packages/geometry/src/internal/test/PUBLIC_OPERATIONS.ts",
  "packages/geometry/src/operations/AutoMovieGeometryLooseSiteOperations.ts",
  "packages/physics/src/internal/loose-simulation/gripEnd.test.ts",
  "packages/physics/src/internal/loose-simulation/loadEnd.ts",
  "packages/physics/src/internal/loose-simulation/turnEndSite.ts",
];

const SHAPES = ["sheet", "volume", "cord"] as const;
type Shape = (typeof SHAPES)[number];
type Request = "place" | "grip" | "turn" | "load";

interface IReady {
  readonly site: unknown;
  readonly findings: readonly unknown[];
  readonly reads: { rest: number; weights: number };
  place(index: number): unknown;
  grip(index: number): unknown;
  turn(index: number): unknown;
  load(index: number): unknown;
}

interface ISource {
  looseTrials(shape: Shape, counting: boolean): { stage: unknown; prepare(): IReady };
}

function requests(input: IMotionWorkload.IInput): Request[] {
  assert(input.first === "place" || input.first === "grip");
  const work: Request[] = input.first === "place" ? ["place", "grip"] : ["grip", "place"];
  work.push("turn");
  if (input.shape === "cord") work.push("load");
  return work;
}

const PHASES = ["first", "forward", "reverse", "round"] as const;

/**
 * Keep the general reading apart from all-axes grips and root-only loads.
 * Each paired trial has six warm round trips and five retained round trips
 * per consumer. Run the two first-consumer orders in separate processes
 * with --input first=place and --input first=grip to isolate startup.
 */
export const loose: IMotionWorkload<ISource> = {
  name: "loose",
  exact: true,
  inputs: [{ shape: SHAPES, first: ["place", "grip"] }],
  cases: (input) => [
    "prepare",
    ...requests(input).flatMap((name) => PHASES.map((phase) => name + "-" + phase)),
  ],
  load: (read) => read<ISource>("@automovie/physics"),
  required: () => ["outputHash", "timing", "findings", "requests"],
  async run(source, { input, observe, report, enter, workSinceLast }) {
    const shape = SHAPES.find((name) => name === input.shape);
    assert(shape, "Unknown loose shape");
    const counting: boolean = observe !== undefined;
    const { stage, prepare } = source.looseTrials(shape, counting);
    const stageHash: string = digest(stage);
    const forward: number[] = Array.from({ length: 64 }, (_, i) => i);
    const reverse: number[] = forward.slice().reverse();
    const round: number[] = [...forward, ...reverse];
    const repeats: number[] = Array.from({ length: 5 }, () => round).flat();

    async function record<T>(
      label: string,
      order: readonly number[],
      run: () => T,
      readyOf: (value: T) => IReady,
      resultOf: (value: T) => unknown,
    ): Promise<T> {
      const before: number = counting ? keptBytes() : 0;
      const { value: { timing, value }, calls } = await sessionCounts(counting, () => measure(run));
      const retained: number | undefined = counting ? keptBytes() - before : undefined;
      const ready = readyOf(value);
      const direct = counting ? { ...ready.reads } : undefined;
      const answer = resultOf(value);
      assert(answer != null && (!Array.isArray(answer) || answer.every((item) => item != null)),
        "A loose-site request failed");
      report({
        case: label,
        outcome: "measured",
        inputHash: digest({ stageHash, label, order, first: input.first }),
        outputHash: digest(answer),
        findings: [...ready.findings],
        requests: order.length || 1,
        state: label === "prepare" ? "cold" : "retained",
        timing,
        calls,
        direct,
        work: workSinceLast?.(),
        retainedWithOutputBytes: retained,
        processMaxRssKiB: process.resourceUsage().maxRSS,
      });
      return value;
    }

    enter?.("prepare");
    const ready = await record("prepare", [], prepare, (value) => value, (value) => value.site);
    for (const name of requests(input)) {
      const read = ready[name];
      for (const phase of PHASES) {
        enter?.(name + "-" + phase);
        const order: number[] = phase === "first" ? [0] : phase === "forward" ? forward
          : phase === "reverse" ? reverse : repeats;
        if (phase === "round") {
          for (let warm = 0; warm < 6; ++warm) round.forEach(read);
          workSinceLast?.();
        }
        ready.reads.rest = ready.reads.weights = 0;
        await record(name + "-" + phase, order, () => order.map(read), () => ready, (values) => values);
      }
    }
    enter?.(null);
  },
};
