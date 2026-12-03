import type { AutoMovieEnginePhysicalProp } from "@automovie/engine";
import type {
  IAutoMovieEntity,
  IAutoMovieMotionEntityPlan,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionProp } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";
import { qclose } from "../../internal/qclose";
import { vclose } from "../../internal/vclose";

/**
 * Check loose-prop plans and their wind-field binding.
 *
 * Scenarios:
 *
 * 1. A seeded wind bends a branch consistently after reordered reads.
 * 2. Four rigid-prop plans preserve their clocks, endpoint holds and refusals.
 * 3. Still air and a crosswind preserve the falling prop's terminal cue and replay.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The cases cover vegetation, rigid physical props and falling-prop flutter.
 * @evidence contracts/development/testing.md#behavioral-verification The public templates prepare each plan and expose its sampled motion and refusals.
 * @evidence contracts/development/testing.md#independent-expectations Seeded replay, authored clocks and separately authored wind readers distinguish the plans from fixed or misbound motion.
 */
export function test_motions_entity_loose_prop_plans(): void {
  checkVegetation();
  checkLooseProps();
  checkWindFlutter();
}

/**
 * Pass the shot's wind and film seconds through the vegetation template.
 *
 * Scenarios:
 *
 * 1. The same seeded wind and branch replay a bend after reordered reads.
 * 2. Invalid wind and invalid branch inputs preserve their respective refusals.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the seeded replay and each input boundary.
 * @evidence contracts/development/testing.md#behavioral-verification The public template prepares and samples the composed wind and branch readers.
 * @evidence contracts/development/testing.md#independent-expectations Same-seed replay and the two diagnosed axes distinguish the intended binding from fixed or skipped inputs.
 */
function checkVegetation(): void {
  const props: AutoMovieMotionProp.IVegetation = {
    branch: {
      base: { x: 3, y: 1, z: 2 },
      direction: { x: 0, y: 1, z: 0 },
      length: 2,
      radius: 0.1,
      tip: 0.08,
      stiffness: 1e7,
      density: 600,
      leaves: 0.4,
      damping: 0.2,
    },
    wind: {
      mean: { x: 8, y: 0, z: 0 },
      gusts: { intensity: 0.12, length: 4, seed: "garden" },
    },
  };
  const plan: ReturnType<typeof AutoMovieMotionProp.vegetation> =
    AutoMovieMotionProp.vegetation(props);
  const replay: ReturnType<typeof AutoMovieMotionProp.vegetation> =
    AutoMovieMotionProp.vegetation(props);
  if (!plan.success || !replay.success) throw new Error("Expected a prepared bend");
  const later: ReturnType<typeof plan.value> = plan.value(5);
  const earlier: ReturnType<typeof plan.value> = plan.value(2);
  const repeated: ReturnType<typeof plan.value> = replay.value(5);
  TestValidator.predicate(
    "the wind travels with the shot clock and the seeded read replays",
    !vclose(later.tip, earlier.tip, 1e-9) &&
      vclose(later.tip, repeated.tip, 1e-9) &&
      vclose(later.axis, repeated.axis, 1e-9) &&
      nclose(later.angle(0.5), repeated.angle(0.5), 1e-9),
  );
  const badWind: ReturnType<typeof AutoMovieMotionProp.vegetation> =
    AutoMovieMotionProp.vegetation({
      ...props,
      wind: {
        ...props.wind,
        gusts: { intensity: 0.12, length: 0, seed: "garden" },
      },
    });
  const badBranch: ReturnType<typeof AutoMovieMotionProp.vegetation> =
    AutoMovieMotionProp.vegetation({
      ...props,
      branch: { ...props.branch, tip: 0 },
    });
  TestValidator.predicate(
    "wind refusal keeps the requested gust input",
    !badWind.success && badWind.type === "gusts" && badWind.axis === "gusts.length",
  );
  TestValidator.predicate(
    "branch refusal keeps the requested tip input",
    !badBranch.success && badBranch.type === "branch" && badBranch.axis === "branch.tip",
  );
}

const ENTITY: IAutoMovieEntity<"body"> = {
  id: "loose-prop",
  profile: null,
  rig: {
    id: "loose-prop-rig",
    bones: [
      {
        bone: "body",
        parent: null,
        joint: { type: "fixed" },
        rest: {
          translation: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 1, y: 1, z: 1 },
        },
      },
    ],
  },
  bodies: [],
  sites: [],
  slots: [],
  effectors: [],
};

/**
 * Bind four loose-prop plans to an entity and publish their film-clock cues.
 *
 * Scenarios:
 *
 * 1. A ball, sliding object, disc and sheet start at authored film seconds.
 *    Their plans preserve the same entity, rigid root and terminal cue.
 * 2. Reads outside each motion hold its endpoint. Reading earlier seconds
 *    between repeated samples leaves the shared pose and rate in agreement.
 * 3. The adjacent inadmissible surface, time, disc angle and drop preserve
 *    the responsible physical command's refusal.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the clocks, endpoint holds and one refusal per physical action.
 * @evidence contracts/development/testing.md#behavioral-verification The test binds all four public actions to a rigid entity and reads their plans and refusals.
 * @evidence contracts/development/testing.md#independent-expectations Authored start times, known terminal event names and endpoint identities check the binding without solving the dynamics again.
 */
function checkLooseProps(): void {
  const surface: AutoMovieEnginePhysicalProp.ISurface = {
    point: { x: 0, y: 0, z: 0 },
    normal: { x: 0, y: 1, z: 0 },
    friction: 0.5,
    resistance: 0.12,
  };
  const from: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0.25, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const roll: AutoMovieEnginePhysicalProp.IRoll = {
    surface,
    from,
    velocity: { x: 2.4, y: 0, z: 0 },
    spin: { x: 0, y: 0, z: 0 },
    radius: 0.25,
    gyration: 0.4,
    start: 4,
    end: 12,
  };
  const slide: AutoMovieEnginePhysicalProp.ISlide = {
    surface,
    from,
    velocity: { x: 3, y: 0, z: 0 },
    start: 5,
    end: 7,
  };
  const spin: AutoMovieEnginePhysicalProp.ISpinDown = {
    surface,
    point: surface.point,
    radius: 0.05,
    thickness: 0.002,
    mass: 0.025,
    tilt: 6,
    start: 7,
  };
  const fall: AutoMovieEnginePhysicalProp.IFlutter = {
    from: { ...from, position: { x: 0, y: 1.5, z: 0 } },
    velocity: { x: 0, y: 0, z: 0 },
    chord: 0.2,
    thickness: 0.002,
    density: 350,
    spin: 0,
    ground: 0,
    start: 9,
  };

  const cases: readonly IPlanCase[] = [
    {
      result: AutoMovieMotionProp.roll({ entity: ENTITY, motion: roll }),
      start: 4,
      cues: ["rolling", "rest"],
    },
    {
      result: AutoMovieMotionProp.slide({ entity: ENTITY, motion: slide }),
      start: 5,
      cues: ["rest"],
    },
    {
      result: AutoMovieMotionProp.spinDown({ entity: ENTITY, motion: spin }),
      start: 7,
      cues: ["flat"],
    },
    {
      result: AutoMovieMotionProp.flutter({ entity: ENTITY, motion: fall }),
      start: 9,
      cues: ["landing"],
    },
  ];
  for (const { result, start, cues } of cases) {
    if (!result.success) throw new Error(result.fix);
    const plan: IAutoMovieMotionEntityPlan<"body"> = result.value;
    TestValidator.equals<readonly string[]>(
      "physical cues in film order",
      plan.instants.map(({ name }): string => name),
      cues,
    );
    TestValidator.predicate(
      "entity identity and terminal cue use the film clock",
      plan.entity === ENTITY &&
        nclose(plan.start, start) &&
        nclose(plan.instants.at(-1)!.time, plan.end) &&
        plan.cycles.length === 0,
    );
    const t: number = (plan.start + plan.end) / 2;
    const root: IAutoMovieRigidTransform = plan.pose(t).root;
    sameFrame("initial hold", plan.pose(start - 1).root, plan.pose(start).root);
    sameFrame(
      "final hold",
      plan.pose(plan.end + 1).root,
      plan.pose(plan.end).root,
    );
    sameFrame("shuffled pose replay", plan.pose(t).root, root);
    sameFrame("rate binds the same root", plan.rate(t)!.transform, root);
  }

  const rolling: AutoMovieMotionProp.IRootResult<"body"> =
    AutoMovieMotionProp.roll({
      entity: ENTITY,
      motion: { ...roll, from: { ...from, position: { x: 0, y: 0.252, z: 0 } } },
    });
  const sliding: AutoMovieMotionProp.IRootResult<"body"> =
    AutoMovieMotionProp.slide({ entity: ENTITY, motion: { ...slide, end: 5 } });
  const spinning: AutoMovieMotionProp.IRootResult<"body"> =
    AutoMovieMotionProp.spinDown({
      entity: ENTITY,
      motion: { ...spin, tilt: 90 },
    });
  const falling: AutoMovieMotionProp.IRootResult<"body"> =
    AutoMovieMotionProp.flutter({
      entity: ENTITY,
      motion: { ...fall, ground: 1.5 },
    });
  TestValidator.predicate(
    "roll rejects an unsupported centre",
    !rolling.success && rolling.type === "apart",
  );
  TestValidator.predicate(
    "slide rejects an empty window",
    !sliding.success && sliding.type === "interval",
  );
  TestValidator.predicate(
    "disc rejects an edge-on release",
    !spinning.success && spinning.type === "tilt",
  );
  TestValidator.predicate(
    "sheet rejects a drop through the floor",
    !falling.success && falling.type === "ground",
  );
}

/**
 * Bind a shot's wind field to the falling-prop template.
 *
 * Scenarios:
 * 1. Still air and a steady crosswind agree with separately authored wind
 *    readers, preserve the landing cue and replay after shuffled reads.
 * 2. Invalid gust length and a release at ground height preserve their
 *    respective wind and fall refusals.
 */
function checkWindFlutter(): void {
  const motion: AutoMovieMotionProp.IWindFlutter<"body">["motion"] = {
    from: {
      position: { x: 0, y: 1.5, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
    velocity: { x: 0, y: 0, z: 0 },
    chord: 0.2,
    thickness: 0.002,
    density: 350,
    spin: 0,
    ground: 0,
    start: 9,
  };
  for (const x of [0, 0.5]) {
    const mean: IAutoMovieVector3 = { x, y: 0, z: 0 };
    const result: ReturnType<typeof AutoMovieMotionProp.flutterInWind<"body">> =
      AutoMovieMotionProp.flutterInWind({
        entity: ENTITY,
        motion,
        wind: { mean },
      });
    const reference: AutoMovieMotionProp.IRootResult<"body"> =
      AutoMovieMotionProp.flutter({
        entity: ENTITY,
        motion: { ...motion, wind: (): IAutoMovieVector3 => ({ ...mean }) },
      });
    if (!result.success) throw new Error(result.fix);
    if (!reference.success) throw new Error(reference.fix);
    const plan: IAutoMovieMotionEntityPlan<"body"> = result.value;
    const landed: IAutoMovieRigidTransform = plan.pose(plan.end).root;
    TestValidator.equals(
      `landing cue in wind ${x}`,
      plan.instants.map(({ name }): string => name),
      ["landing"],
    );
    TestValidator.predicate(
      "the composed wind preserves the entity and the landing clock",
      plan.entity === ENTITY &&
        nclose(plan.start, 9) &&
        nclose(plan.end, reference.value.end) &&
        nclose(plan.instants[0]!.time, plan.end),
    );
    plan.pose(plan.start);
    sameFrame(
      "landing uses the supplied field",
      landed,
      reference.value.pose(plan.end).root,
    );
    sameFrame("landing replays", plan.pose(plan.end).root, landed);
  }

  const mean: IAutoMovieVector3 = { x: 0.5, y: 0, z: 0 };
  const badWind = AutoMovieMotionProp.flutterInWind({
    entity: ENTITY,
    motion,
    wind: { mean, gusts: { intensity: 0.12, length: 0, seed: "garden" } },
  });
  const badRelease = AutoMovieMotionProp.flutterInWind({
    entity: ENTITY,
    motion: { ...motion, ground: motion.from.position.y },
    wind: { mean },
  });
  TestValidator.predicate(
    "bad gust length preserves the wind refusal",
    !badWind.success && badWind.type === "gusts" && badWind.axis === "gusts.length",
  );
  TestValidator.predicate(
    "release at ground height preserves the fall refusal",
    !badRelease.success && badRelease.type === "ground" && badRelease.axis === "ground",
  );
}

interface IPlanCase {
  result: AutoMovieMotionProp.IRootResult<"body">;
  start: number;
  cues: readonly string[];
}

function sameFrame(
  label: string,
  actual: IAutoMovieRigidTransform,
  expected: IAutoMovieRigidTransform,
): void {
  TestValidator.predicate(
    label,
    vclose(actual.position, expected.position, 1e-9) &&
      qclose(actual.rotation, expected.rotation, 1e-9),
  );
}
