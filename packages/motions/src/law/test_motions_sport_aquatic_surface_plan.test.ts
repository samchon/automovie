import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAquatic,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../test/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../test/src/support/motions/motionActionContext";
import { nclose } from "../../../../test/src/support/numeric/nclose";

/**
 * Keep the in-place surface rows on their own immersed clocks.
 *
 * Scenarios:
 *
 * 1. Exercise every technique at a film offset, with provisional cadence,
 *    technique-specific cues, an immersed finish and a cut at `relax`.
 * 2. Replay the crawl with a second seed. Scale two dog paddle cycles once
 *    by occurrence tempo, and sample its finite hip positions and horizontal
 *    pin out of order through the approach to `relax`.
 * 3. Refuse a dry entry, either occupied hand, a fractional or zero count,
 *    and a second falter cycle beside the admitted single cycle.
 * 4. Treading and back-floating select their fixed surface rows with the
 *    default count or two cycles at a changed tempo. Both inherit dry-entry
 *    and fractional-count refusals.
 */
export async function test_motions_sport_aquatic_surface_plan(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const options: motionActionContext.IOptions = {
    posture: {
      root: { x: 1, y: 0.8, z: -2 },
      yaw: 25,
      pitch: 0,
      roll: 0,
      limbs: {},
      joints: body.relaxed,
    },
    base: { kind: "immersed" },
    supports: [],
    offset: 3,
  };

  // Chollet et al. (2000), 100 m propulsive share and skill endpoints.
  // The fixture's 2/3 sequencing skill eases to 20/27 between the endpoints.
  const crawlLag: number = 0.465 + (7 * 0.0607 + 20 * 0.0176) / 27;
  const rows: readonly IRow[] = [
    {
      kind: "frontCrawl",
      period: 1.4,
      cycles: 2,
      beats: [
        ["entryRight", 0],
        ["entryLeft", crawlLag],
        ["breath", 0.8],
      ],
    },
    { kind: "breaststroke", period: 1.35, cycles: 1, beats: [] },
    { kind: "backstroke", period: 1.4, cycles: 1, beats: [] },
    {
      kind: "dogPaddle",
      period: 1.1,
      cycles: 2,
      beats: [
        ["reachRight", 0],
        ["reachLeft", 0.5],
        ["breath", 0.75],
      ],
    },
    {
      kind: "treadWater",
      period: 1,
      cycles: 1,
      beats: [["cycle", 0]],
      fixed: AutoMovieMotionHumanAquatic.treadWater,
    },
    {
      kind: "float",
      period: 2,
      beats: [],
      fixed: AutoMovieMotionHumanAquatic.floating,
    },
    { kind: "falter", period: 1.65, beats: [] },
  ];
  for (const row of rows) {
    checkSurface(planAt(row), row, 1);
    const { fixed } = row;
    if (fixed === undefined) continue;

    checkSurface(
      fixed(motionActionContext(body, { water: 0.8 }, options)),
      { ...row, cycles: 3 },
      1,
    );
    checkSurface(
      fixed(
        motionActionContext(
          body,
          { water: 0.8, cycles: 2 },
          {
            ...options,
            tempo: 1.25,
            seed: "fixed-surface-second-take",
          },
        ),
      ),
      { ...row, cycles: 2 },
      1.25,
    );
    for (const [cycles, override, kind, axis] of [
      [1, { base: { kind: "standing" } }, "base", "base"],
      [1.5, {}, "parameter", "cycles"],
    ] as const) {
      const refusal: AutoMovieMotionHumanRefusal | null = captureRefusal(
        AutoMovieMotionHumanRefusal,
        () =>
          fixed(
            motionActionContext(
              body,
              { water: 0.8, cycles },
              { ...options, ...override },
            ),
          ),
      );
      TestValidator.equals(
        `${row.kind} fixed row refusal on ${axis}`,
        [refusal?.kind, refusal?.axis],
        [kind, axis],
      );
    }
  }

  const crawl: IRow = rows[0]!;
  checkCues(planAt(crawl, { seed: "another" }), crawl, 1);

  const dog: IRow = rows[3]!;
  const tempo: number = 1.25;
  const slow: IAutoMovieMotionHumanPrepared = planAt(dog, { tempo });
  checkCues(slow, dog, tempo);
  const read: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
    AutoMovieMotionHumanEvaluator.prepareRead(body, slow);
  const display: ReturnType<typeof motionActionContext.prepareDisplay> =
    motionActionContext.prepareDisplay(body);
  const middle: number = 0.75 * dog.period * tempo;
  // The isolated evaluator writes the swim on [0, end).
  for (const time of [0, middle, slow.end - 1e-6, 0.6, middle]) {
    const { bones }: motionActionContext.IDisplay = display(
      read(time, [], undefined, options.posture),
    );
    const head: IAutoMovieVector3 =
      bones[AutoMovieEngineBoneIndex.head]!.worldPosition;
    const left: IAutoMovieVector3 =
      bones[AutoMovieEngineBoneIndex.leftUpperLeg]!.worldPosition;
    const right: IAutoMovieVector3 =
      bones[AutoMovieEngineBoneIndex.rightUpperLeg]!.worldPosition;
    TestValidator.predicate(
      `dog paddle keeps hips submerged below water while holding the head above 0.8 m at ${time} s`,
      left.y > 0.2 &&
        left.y < 0.8 &&
        right.y > 0.2 &&
        right.y < 0.8 &&
        head.y > 0.8,
    );
    TestValidator.predicate(
      `dog paddle holds the horizontal entry location at ${time} s`,
      nclose((left.x + right.x) / 2, 1, 0.005) &&
        nclose((left.z + right.z) / 2, -2, 0.005),
    );
  }

  const tread: IRow = rows[4]!;
  const falter: IRow = rows[6]!;
  for (const [row, overrides, kind, axis] of [
    [tread, { base: { kind: "standing" } }, "base", "base"],
    [tread, { holds: { left: "prop" } }, "affordance", "leftHand"],
    [tread, { holds: { right: "prop" } }, "affordance", "rightHand"],
    [{ ...tread, cycles: 0 }, {}, "parameter", "cycles"],
    [{ ...tread, cycles: 1.5 }, {}, "parameter", "cycles"],
    [{ ...falter, cycles: 2 }, {}, "parameter", "cycles"],
  ] as const) {
    const refusal: AutoMovieMotionHumanRefusal | null = captureRefusal(
      AutoMovieMotionHumanRefusal,
      () => planAt(row, overrides),
    );
    TestValidator.equals(
      `${row.kind} refuses ${axis}`,
      [refusal?.kind, refusal?.axis],
      [kind, axis],
    );
  }

  function planAt(
    { kind, cycles }: IRow,
    override: motionActionContext.IOptions = {},
  ): IAutoMovieMotionHumanPrepared {
    return AutoMovieMotionHumanAquatic.surfaceInPlace(
      motionActionContext<AutoMovieMotionHumanAquatic.ISurfaceInPlace>(
        body,
        { kind, water: 0.8, ...(cycles === undefined ? {} : { cycles }) },
        { ...options, ...override },
      ),
    );
  }
}

/** The independent neutral cadence and extra cycle cues of one row. */
interface IRow {
  kind: AutoMovieMotionHumanAquatic.SurfaceKind;
  period: number;
  cycles?: number;
  beats: readonly (readonly [name: string, share: number])[];
  fixed?: typeof AutoMovieMotionHumanAquatic.treadWater;
}

/** Check the cues, immersed handoff and outgoing cut of a surface row. */
function checkSurface(
  plan: IAutoMovieMotionHumanPrepared,
  row: IRow,
  tempo: number,
): void {
  checkCues(plan, row, tempo);
  TestValidator.equals(`${row.kind} family`, plan.family, "swim");
  TestValidator.equals(`${row.kind} finish`, plan.ends?.kind, "immersed");
  TestValidator.equals(`${row.kind} rigid contacts`, plan.contacts, []);
  TestValidator.equals(
    `${row.kind} outgoing cut`,
    plan.interrupts.swim?.map(({ window, kind, entry }) => ({
      window,
      kind,
      entry,
    })),
    [{ window: { start: "relax", end: 1 }, kind: "inertialize", entry: 0 }],
  );
}

/** Compare every cue with the row's timing in local seconds. */
function checkCues(
  plan: IAutoMovieMotionHumanPrepared,
  { kind, period, cycles = kind === "falter" ? 1 : 3, beats }: IRow,
  tempo: number,
): void {
  const seconds: number = period * tempo;
  const end: number = cycles * seconds;
  const expected: IAutoMovieMotionEvent[] = [{ name: "relax", time: end }];
  for (let cycle: number = 0; cycle < cycles; ++cycle) {
    expected.push({ name: `stroke${cycle + 1}`, time: cycle * seconds });
    for (const [name, share] of beats)
      expected.push({
        name: `${name}${cycle + 1}`,
        time: (cycle + share) * seconds,
      });
  }
  if (kind === "falter")
    expected.push(
      { name: "falter", time: 0.31 * seconds },
      { name: "dip", time: 0.58 * seconds },
      { name: "breath", time: 0.8 * seconds },
    );
  TestValidator.equals(
    `${kind} cue set`,
    plan.events.map(({ name }) => name).sort((a, b) => a.localeCompare(b)),
    expected.map(({ name }) => name).sort((a, b) => a.localeCompare(b)),
  );
  TestValidator.predicate(`${kind} duration`, nclose(plan.end, end, 1e-9));
  for (const { name, time } of expected)
    TestValidator.predicate(
      `${kind} ${name} at local second ${time}`,
      nclose(plan.events.find((event) => event.name === name)!.time, time, 1e-9),
    );
}
