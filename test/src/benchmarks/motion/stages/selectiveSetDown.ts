import {
  AutoMovieArchetypeDie,
  AutoMovieArchetypeTable,
} from "@automovie/archetypes";
import type { AutoMovieCompiler } from "@automovie/compiler";
import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerLocation,
  IAutoMovieFrameReference,
  IAutoMovieHumanInput,
  IAutoMovieInstantReference,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import {
  AutoMovieMotionHandling,
  AutoMovieMotionSelectiveSetDown,
} from "@automovie/motions";

import { sdkBody } from "../../../fixtures/e2e-template-sdk/internal/sdkBody";
import { sdkFrames } from "../../../fixtures/e2e-template-sdk/internal/sdkFrames";
import { sdkGrasp } from "../../../fixtures/e2e-template-sdk/internal/sdkGrasp";
import { sdkStage } from "../../../fixtures/e2e-template-sdk/internal/sdkStage";
import { sdkStand } from "../../../fixtures/e2e-template-sdk/internal/sdkStand";
import type { IMotionStage } from "./IMotionStage";

/**
 * A person at a bench holds a die in the left hand all the time. The right hand takes the die
 * `keeper`, stows it in the palm, takes the die `chosen`, puts only that one on its mark, and at
 * last puts the keeper down too.
 *
 * All places and seconds are chosen.
 */
export function selectiveSetDown(compiler: AutoMovieCompiler): IMotionStage {
  const human: IAutoMovieHumanInput = sdkBody("worker");
  const bench = AutoMovieArchetypeTable.create(
    {
      kind: "workbench",
      id: "bench",
      location: LOCATION,
      height: TOP,
      mass: 52,
    },
    1,
  );
  const cube = AutoMovieArchetypeDie.create({
    id: "die",
    location: LOCATION,
    mass: 0.005,
  });
  const lies = (id: string, { x, z }: ISpot): sdkStage.IThing => ({
    id,
    model: cube,
    at: { x, y: TOP, z },
  });
  return {
    declarations: [human, bench, cube],
    staging: sdkStage(compiler, {
      id: "two-dice",
      location: LOCATION,
      end: moment("places keeper/end", 0.3),
      people: [{ human, at: { x: 0, z: 0 } }],
      things: [
        { model: bench, at: { x: 0, y: 0, z: BENCH }, fixed: true },
        lies("chosen", CHOSEN),
        lies("keeper", KEEPER),
        lies("other", OTHER),
      ],
      statements: [
        sdkStand(human.id, LOCATION, null),

        AutoMovieMotionHandling.pickUp({
          ...takes("left", "other", OTHER, 0.06),
          id: "takes other",
          location: LOCATION,
          from: moment("start", 0.3),
          holds: null,
          stays: null,
        }),
        AutoMovieMotionSelectiveSetDown.stage({
          id: "sorts",
          location: LOCATION,
          from: moment("takes other/end"),
          stowed: 0.5,
          takes: takes("right", "keeper", KEEPER, 0.06),
          selects: takes("right", "chosen", CHOSEN, 0.05),
          stows: {
            to: {
              a: beside(on(human.id, "rightPalm"), { y: 0.01, z: 0.04 }),
              b: facing(middle("keeper")),
              hold: near(30),
            },
            overlap: 0.1,
            holds: moment("places keeper/leaves"),
            stance: UNSTATED,
            closes: { bends: STOWED, arrives: 0.2 },
          },
          sets: {
            place: {
              a: onBench(MARK),
              b: facing(on("chosen")),
              clear: 0.05,
              hold: { turnY: { type: "open" } },
            },
            arrives: 0.8,
            releases: 0.3,
            opens: null,
            stays: null,
            stance: UNSTATED,
            returns: {
              end: on(human.id, "rightPalm"),
              target: over(MARK, 0.2),
              arrives: 0.5,
              hold: near(30),
              stance: UNSTATED,
            },
          },
        }),
        AutoMovieMotionHandling.putDown({
          id: "places keeper",
          location: LOCATION,
          from: moment("sorts/end", 0.2),
          grip: null,
          place: {
            a: onBench(LAST),
            b: facing(on("keeper")),
            clear: 0.05,
            hold: { turnY: { type: "open" } },
          },
          arrives: 0.8,
          releases: 0.2,
          opens: null,
          stays: null,
          stance: UNSTATED,
          returns: {
            end: on(human.id, "rightPalm"),
            target: over(LAST, 0.2),
            arrives: 0.5,
            hold: near(30),
            stance: UNSTATED,
          },
        }),
        ...promises(),
      ],
    }),
  };
}

interface ISpot {
  readonly x: number;
  readonly z: number;
}

const { on, beside, facing, moment, near, stood, UNSTATED } = sdkFrames;
const LOCATION: IAutoMovieCompilerLocation = {
  file: "test/src/benchmarks/motion/stages/selectiveSetDown.ts",
  line: 1,
  column: 1,
};

/** Metres from the floor to the top of the bench, and from the person to its middle. */
const TOP: number = 0.92;
const BENCH: number = 0.72;

/** Where the dice lie at first, and where the right hand puts its two. */
const CHOSEN: ISpot = { x: -0.28, z: 0.48 };
const KEEPER: ISpot = { x: -0.18, z: 0.49 };
const OTHER: ISpot = { x: 0.26, z: 0.47 };
const MARK: ISpot = { x: -0.29, z: 0.6 };
const LAST: ISpot = { x: -0.06, z: 0.61 };

/** Metres from the bottom of a die to its middle. */
const HALF: number = 0.008;

/** The outer fingers of the right hand folded over what lies in the palm. */
const STOWED = ((): readonly [IBend, ...IBend[]] => {
  const [first, ...others] = ["Ring", "Little"].flatMap((digit) => [["Proximal", 80], ["Intermediate", 90], ["Distal", 50]].map((
    [joint, value],
  ): IBend =>
    ({ coordinate: { body: "worker", of: `right${digit}${joint}`, axis: "flexion" }, value: Number(value), spread: 8 })));
  return [first!, ...others];
})();
type IBend = NonNullable<AutoMovieMotionSelectiveSetDown.IStage["stows"]["closes"]>["bends"][number];

/** A place on the bench, whose site `top` lies in the middle of it. */
function onBench({ x, z }: ISpot): IAutoMovieFrameReference {
  return beside(on("bench", "top"), { x, z: z - BENCH });
}

/** A palm that looks down over a place of the bench, with its fingers ahead. */
function over(spot: ISpot, up: number): IAutoMovieFrameReference {
  return facing(beside(onBench(spot), { y: up }));
}

function middle(die: string): IAutoMovieFrameReference {
  return beside(on(die), { y: HALF });
}

/** The thumb and two fingers take a die from above and lift it. */
function takes(
  side: AutoMovieHumanSide,
  die: string,
  from: ISpot,
  lift: number,
): AutoMovieMotionSelectiveSetDown.IStage["takes"] {
  return {
    support: { a: onBench(from), b: facing(on(die)), clear: 0.03 },
    // Between the pads of a grown man's hand.
    grip: { a: beside(on("worker", `${side}Palm`), { y: 0.045, z: 0.08 }), b: facing(middle(die)), hold: near(10) },
    arrives: 0.7, loads: 0.15, stance: UNSTATED,
    closes: sdkGrasp({ person: "worker", side, on: die, digits: ["Thumb", "Index", "Middle"], open: "pinched" }),
    carry: { end: middle(die), target: beside(onBench(from), { y: HALF + lift }), arrives: 0.4, hold: near(30), stance: UNSTATED },
  };
}

/** What the staging demands beside its contacts. */
function promises(): readonly IAutoMovieStagingStatement[] {
  const bench: IAutoMovieFrameReference = on("bench", "top");
  const up = { x: 0, y: 1, z: 0 } as const;
  const lifted = (
    die: string,
    at: IAutoMovieInstantReference,
  ): IAutoMovieStagingStatement =>
    demands(
      `${die} is off the bench`,
      at,
      { type: "distance", from: bench, to: on(die), along: up },
      { least: 0.01 },
    );
  const settled: IAutoMovieInstantReference = moment("sorts/settled");
  return [
    lifted("keeper", settled),
    lifted("other", settled),
    demands(
      "the chosen die stays on its mark",
      moment("places keeper/end"),
      { type: "distance", from: stood(on("chosen"), settled), to: on("chosen") },
      { most: 0.001 },
    ),
    demands(
      "the dice are apart in the hand",
      moment("sorts/selected"),
      { type: "distance", from: on("chosen"), to: on("keeper") },
      { least: 0.017 },
    ),
  ];
}

function demands(
  id: string,
  at: IAutoMovieInstantReference,
  measure: Extract<IDemand["that"], { readonly type: "within" }>["measure"],
  within: Extract<IDemand["that"], { readonly type: "within" }>["within"],
): IAutoMovieStagingStatement {
  return {
    type: "condition",
    id,
    location: LOCATION,
    when: { type: "moment", at },
    that: { type: "within", measure, within },
    required: true,
  };
}
type IDemand = Extract<IAutoMovieStagingStatement, { readonly type: "condition" }>;
