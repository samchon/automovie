import { AutoMovieEngineMotionPath } from "@automovie/engine";
import type {
  IAutoMovieMotionCycle,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { AutoMovieMotionInvertebrate } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";
import { qclose } from "../../internal/qclose";
import { vclose } from "../../internal/vclose";

/**
 * Pin the two alternating gait presets and their film clock.
 *
 * Scenarios:
 * 1. An insect and a spider alternate distinct support groups, with a
 *    half-stride handoff and each foot retained in rig order.
 * 2. The stride clock starts at the authored second and holds at both ends.
 * 3. The clock refuses zero frequency and an empty window.
 */
export function test_motions_legged_invertebrate(): void {
  checkAlternatingSupport();
  checkMyriapods();
  checkWings();
  checkWormUndulation();
}

function checkAlternatingSupport(): void {
  const pairs: readonly [
    AutoMovieMotionInvertebrate.ILegPair,
    AutoMovieMotionInvertebrate.ILegPair,
    AutoMovieMotionInvertebrate.ILegPair,
    AutoMovieMotionInvertebrate.ILegPair,
  ] = [
    { left: "l1", right: "r1" },
    { left: "l2", right: "r2" },
    { left: "l3", right: "r3" },
    { left: "l4", right: "r4" },
  ];
  const tripod: AutoMovieMotionInvertebrate.ITripod = {
    pairs: [pairs[0], pairs[1], pairs[2]],
    start: 2,
    end: 3.25,
    frequency: 2,
  };
  const rows: readonly IAlternatingCase[] = [
    {
      name: "insect tripod",
      planned: AutoMovieMotionInvertebrate.insectTripod(tripod),
      first: ["l1", "r2", "l3"],
      next: ["r1", "l2", "r3"],
      order: ["l1", "r1", "l2", "r2", "l3", "r3"],
    },
    {
      name: "spider tetrapod",
      planned: AutoMovieMotionInvertebrate.spiderTetrapod({ ...tripod, pairs }),
      first: ["r1", "l2", "r3", "l4"],
      next: ["l1", "r2", "l3", "r4"],
      order: ["l1", "r1", "l2", "r2", "l3", "r3", "l4", "r4"],
    },
  ];
  for (const { name, planned, first, next, order } of rows) {
    if (!planned.success) throw new Error(planned.fix);
    const stride: IAutoMovieMotionCycle.IPlanned = planned.value;
    const feet: readonly IAutoMovieMotionCycle.IFootfall[] =
      stride.footfalls(2);
    TestValidator.equals<readonly string[]>(
      `${name} keeps all effector IDs in leg order`,
      feet.map(({ effector }): string => effector),
      order,
    );
    TestValidator.equals<readonly string[]>(
      `${name} phase-zero group`,
      atPhase(feet, 0),
      first,
    );
    TestValidator.equals<readonly string[]>(
      `${name} phase-half group`,
      atPhase(feet, 0.5),
      next,
    );
    TestValidator.predicate(
      `${name} hands contact to the next group halfway through the stride`,
      feet.every(({ duty }): boolean => nclose(duty, 0.5)),
    );
    TestValidator.predicate(
      `${name} holds outside its film window and inverts the half-stride cue`,
      stride.name === "stride" &&
        nclose(stride.phase(4), 0.5) &&
        stride.count(4) === 2 &&
        stride.period(4) === Infinity &&
        nclose(stride.phase(1), 0) &&
        stride.period(1) === Infinity &&
        nclose(stride.when(0.5), 2.25) &&
        nclose(stride.period(2.25), 0.5) &&
        nclose(stride.when(2.5), 3.25) &&
        stride.when(3) === Infinity,
    );
  }

  TestValidator.error("zero stride frequency is refused", () =>
    AutoMovieMotionInvertebrate.insectTripod({ ...tripod, frequency: 0 }),
  );
  TestValidator.error("an empty stride window is refused", () =>
    AutoMovieMotionInvertebrate.insectTripod({ ...tripod, end: tripod.start }),
  );
}

/**
 * Keep segmented travel and leg waves on the authored film clock.
 *
 * Scenarios:
 * 1. A centipede has one pair per leg-bearing segment and cues a wave toward
 *    the tail. A millipede has two pairs and cues the other direction.
 * 2. The body follows the head reader. Stride queries leave the head reader
 *    untouched and the body pose replays after an out-of-order query.
 * 3. A short path refuses segment geometry and zero duty refuses the gait.
 */
function checkMyriapods(): void {
  const path: ReturnType<typeof AutoMovieEngineMotionPath.prepare> =
    AutoMovieEngineMotionPath.prepare({
      points: [
        { x: 0, y: 0, z: 0 },
        { x: 0, y: 0, z: 1 },
      ],
      join: "straight",
    });
  if (!path.success) throw new Error(path.fix);
  let headReads: number = 0;
  const centipede: AutoMovieMotionInvertebrate.IMyriapodTravel = {
    path: path.value,
    head: (t: number): number => {
      ++headReads;
      return 0.45 + 0.1 * (t - 2);
    },
    segments: [
      { link: "head", length: 0.05, pairs: [] },
      { link: "front", length: 0.1, pairs: [{ left: "l1", right: "r1" }] },
      { link: "rear", length: 0.1, pairs: [{ left: "l2", right: "r2" }] },
    ],
    stride: { start: 2, end: 4, frequency: 4, duty: 0.75, lag: 0.875 },
  };
  const millipede: AutoMovieMotionInvertebrate.IMyriapodTravel = {
    ...centipede,
    segments: [
      { link: "head", length: 0.05, pairs: [] },
      {
        link: "front",
        length: 0.1,
        pairs: [
          { left: "l1", right: "r1" },
          { left: "l2", right: "r2" },
        ],
      },
      {
        link: "rear",
        length: 0.1,
        pairs: [
          { left: "l3", right: "r3" },
          { left: "l4", right: "r4" },
        ],
      },
    ],
    stride: { ...centipede.stride, lag: 0.125, opposition: 0 },
  };
  const rows: readonly IMyriapodCase[] = [
    {
      name: "centipede",
      props: centipede,
      effectors: ["l1", "r1", "l2", "r2"],
      phases: [0.875, 0.375, 0, 0.5],
    },
    {
      name: "millipede",
      props: millipede,
      effectors: ["l1", "r1", "l2", "r2", "l3", "r3", "l4", "r4"],
      phases: [0.375, 0.375, 0.25, 0.25, 0.125, 0.125, 0, 0],
    },
  ];
  for (const { name, props, effectors, phases } of rows) {
    const before: number = headReads;
    const result: AutoMovieMotionInvertebrate.IMyriapodResult =
      AutoMovieMotionInvertebrate.myriapodTravel(props);
    if (!result.success) throw new Error(result.fix);
    const { body, stride }: AutoMovieMotionInvertebrate.IMyriapodPlan =
      result.value;
    const feet: readonly IAutoMovieMotionCycle.IFootfall[] =
      stride.footfalls(3);
    TestValidator.equals<readonly string[]>(
      `${name} flattens pairs in segment order and skips the legless head`,
      feet.map(({ effector }): string => effector),
      effectors,
    );
    TestValidator.predicate(
      `${name} uses the selected wave, duty and film clock`,
      feet.every(
        ({ touchdown, duty }, i): boolean =>
          nclose(touchdown, phases[i]!) && nclose(duty, 0.75),
      ) && nclose(stride.when(4), 3) && headReads === before,
    );

    const middle: IAutoMovieRigidTransform[] = body.at(3);
    body.at(2);
    const replay: IAutoMovieRigidTransform[] = body.at(3);
    TestValidator.predicate(
      `${name} shows one world frame per segment and follows the head cue`,
      middle.length === 3 &&
        vclose(middle[0]!.position, { x: 0, y: 0, z: 0.55 }) &&
        replay.length === middle.length &&
        replay.every(
          (frame, i): boolean =>
            vclose(frame.position, middle[i]!.position) &&
            qclose(frame.rotation, middle[i]!.rotation),
        ),
    );
  }

  const short: AutoMovieMotionInvertebrate.IMyriapodResult =
    AutoMovieMotionInvertebrate.myriapodTravel({
      ...centipede,
      segments: [{ link: "long", length: 1.001, pairs: [] }],
    });
  TestValidator.predicate(
    "a path shorter than the chain gives the required occupied span",
    !short.success &&
      short.type === "length" &&
      short.axis === "path" &&
      short.feasible?.type === "range" &&
      nclose(short.feasible.minimum ?? 0, 1.001),
  );
  const duty: AutoMovieMotionInvertebrate.IMyriapodResult =
    AutoMovieMotionInvertebrate.myriapodTravel({
      ...centipede,
      stride: { ...centipede.stride, duty: 0 },
    });
  TestValidator.predicate(
    "zero duty keeps the gait kernel's refusal",
    !duty.success && duty.type === "duty" && duty.axis === "duty",
  );
}

/**
 * Route the insect and butterfly wing presets to their prepared wing poses.
 *
 * Scenarios:
 * 1. Flap and flap-glide use elevation. Hover uses sweep and glide holds.
 * 2. An authored flap-glide duty pauses the beat. Omitted duty keeps flapping.
 * 3. A zero measured frequency remains a wing refusal.
 */
function checkWings(): void {
  const flap: AutoMovieMotionInvertebrate.IWings = {
    mass: 0.0003,
    span: 0.05,
    area: 0.001,
    frequency: 40,
    amplitude: 60,
    mode: "flap",
  };
  const rows: readonly IWingCase[] = [
    { mode: "flap", elevation: 30, sweep: 0 },
    { mode: "hover", elevation: 0, sweep: 30 },
    { mode: "glide", elevation: 0, sweep: 0 },
    { mode: "flapGlide", elevation: 30, sweep: 0 },
  ];
  for (const { mode, elevation, sweep } of rows) {
    const result: ReturnType<typeof AutoMovieMotionInvertebrate.insectWings> =
      AutoMovieMotionInvertebrate.insectWings({ ...flap, mode });
    if (!result.success) throw new Error(result.fix);
    const { at, frequency, turns }: typeof result.value = result.value;
    TestValidator.predicate(
      `${mode} selects the authored axis and holds its entry before zero`,
      nclose(at(-1).elevation, elevation) &&
        nclose(at(-1).sweep, sweep) &&
        nclose(at(0).elevation, elevation) &&
        nclose(at(0).sweep, sweep) &&
        nclose(at(0.0125).elevation, -elevation) &&
        nclose(at(0.0125).sweep, -sweep) &&
        nclose(frequency, mode === "glide" ? 0 : 40) &&
        nclose(turns(0.0375), mode === "glide" ? 0 : 1.5),
    );
  }
  const paused: ReturnType<typeof AutoMovieMotionInvertebrate.insectWings> =
    AutoMovieMotionInvertebrate.insectWings({
      ...flap,
      mode: "flapGlide",
      duty: 0.5,
    });
  TestValidator.predicate(
    "flap-glide publishes a held pose during the authored pause",
    paused.success &&
      nclose(paused.value.turns(0.0375), 1) &&
      nclose(paused.value.at(0.0375).elevation, 30),
  );
  const refused: ReturnType<typeof AutoMovieMotionInvertebrate.insectWings> =
    AutoMovieMotionInvertebrate.insectWings({ ...flap, frequency: 0 });
  TestValidator.predicate(
    "zero active frequency is refused",
    !refused.success &&
      refused.type === "frequency" &&
      refused.axis === "frequency",
  );
}

/**
 * Select the anchored lateral wave for a nematode's body.
 *
 * Scenarios:
 * 1. The wave bends to both sides in the ground plane while the head stays
 *    fixed, and entry replays after a later sample.
 * 2. Zero winding admits a straight pose and negative winding is refused.
 */
function checkWormUndulation(): void {
  const props: AutoMovieMotionInvertebrate.IWormUndulation = {
    links: [0.00015, 0.00015, 0.00015],
    wavelength: 0.0009,
    frequency: 2,
    winding: 32,
    phase: 0.625,
  };
  const result: ReturnType<typeof AutoMovieMotionInvertebrate.wormUndulation> =
    AutoMovieMotionInvertebrate.wormUndulation(props);
  if (!result.success) throw new Error(result.fix);
  const entry: IAutoMovieRigidTransform[] = result.value.at(0);
  const opposite: IAutoMovieRigidTransform[] = result.value.at(0.25);
  const replay: IAutoMovieRigidTransform[] = result.value.at(0);
  TestValidator.predicate(
    "the body undulates in XZ about the same fixed head point",
    entry.length === 3 &&
      opposite.length === 3 &&
      vclose(entry[0]!.position, { x: 0, y: 0, z: 0 }, 1e-9) &&
      vclose(opposite[0]!.position, entry[0]!.position, 1e-9) &&
      [...entry, ...opposite].every(({ position }): boolean =>
        nclose(position.y, 0, 1e-9),
      ) &&
      entry[1]!.position.x > 1e-6 &&
      opposite[1]!.position.x < -1e-6,
  );
  TestValidator.predicate(
    "the entry pose replays after a later read",
    replay.length === entry.length &&
      replay.every(
        (frame, i): boolean =>
          vclose(frame.position, entry[i]!.position, 1e-9) &&
          qclose(frame.rotation, entry[i]!.rotation),
      ),
  );
  const flat: ReturnType<typeof AutoMovieMotionInvertebrate.wormUndulation> =
    AutoMovieMotionInvertebrate.wormUndulation({ ...props, winding: 0 });
  const refused: ReturnType<typeof AutoMovieMotionInvertebrate.wormUndulation> =
    AutoMovieMotionInvertebrate.wormUndulation({ ...props, winding: -0.001 });
  TestValidator.predicate(
    "zero winding is admitted beside the negative winding refusal",
    flat.success &&
      vclose(flat.value.at(0.125)[2]!.position, { x: 0, y: 0, z: -0.0003 }, 1e-9) &&
      !refused.success &&
      refused.type === "amplitude" &&
      refused.axis === "winding" &&
      refused.feasible?.type === "range" &&
      refused.feasible.minimum === 0,
  );
}

/** One alternating gait and the groups it alternates. */
interface IAlternatingCase {
  name: string;
  planned: AutoMovieMotionInvertebrate.IStrideResult;
  first: readonly string[];
  next: readonly string[];
  order: readonly string[];
}

/** One combination of segment pair count and leg-wave direction. */
interface IMyriapodCase {
  name: string;
  props: AutoMovieMotionInvertebrate.IMyriapodTravel;
  effectors: readonly string[];
  phases: readonly number[];
}

/** One wing preset's starting stroke axes, in degrees. */
interface IWingCase {
  mode: AutoMovieMotionInvertebrate.IWings["mode"];
  elevation: number;
  sweep: number;
}

/** The IDs touching down at a requested stride phase. */
function atPhase(
  feet: readonly IAutoMovieMotionCycle.IFootfall[],
  phase: number,
): string[] {
  return feet
    .filter(({ touchdown }): boolean => nclose(touchdown, phase))
    .map(({ effector }): string => effector);
}
