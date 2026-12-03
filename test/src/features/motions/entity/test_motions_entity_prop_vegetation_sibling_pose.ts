import {
  AutoMovieEngineAir,
  AutoMovieEngineEntity,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  IAutoMovieArticulatedRig,
  IAutoMovieEntity,
  IAutoMovieJoint,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionPose,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
  IAutoMovieWind,
} from "@automovie/interface";
import { AutoMovieMotionProp } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";
import { qclose } from "../../internal/qclose";
import { vclose } from "../../internal/vclose";

/**
 * Pose two sibling branch hinges together in one prepared shot wind field.
 *
 * Scenarios:
 *
 * 1. A single displayed pose places two differently oriented hinges on a
 *    fixed parent. Shear gives each tip its own transverse load and turn.
 * 2. Seeded playback matches two independent single-branch plans, with the
 *    same seed in reverse order and at held ends. A different seed moves
 *    both tips. The combined plan reads the seed once, and playback never
 *    prepares another gust field.
 * 3. Duplicate, descendant, misaligned and other invalid hinges return
 *    typed refusals at the input that failed.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the distinct displayed frames, fixed parent, seeded replay, held ends and refusal cases.
 * @evidence contracts/development/testing.md#behavioral-verification Samples both displayed branch frames from the same public entity pose. Compares shared and separate preparations through the two public commands with one observed seeded wind input.
 * @evidence contracts/development/testing.md#independent-expectations The imposed root yaw and branch tilt yield each world pivot and direction. The cylindrical cantilever slope with midpoint shear gives each independent steady tip. The equivalent isolated hinges preserve each branch's seeded response.
 */
export function test_motions_entity_prop_vegetation_sibling_pose(): void {
  const input: Input = orchard();
  const steady: IAutoMovieMotionEntityPlan<Link> = admitted(input);
  const shown: IAutoMovieEntity.IPrepared<Link, string> =
    AutoMovieEngineEntity.prepare(steady.entity);
  const pose: IAutoMovieMotionPose<Link> = steady.pose(5);
  const frames: Frames = shown.pose(pose).links;
  TestValidator.predicate(
    "the root and sibling parent keep their placed frames",
    vclose(frames.root.position, input.placement.position, 1e-9) &&
      qclose(frames.root.rotation, input.placement.rotation, 1e-9) &&
      vclose(frames.trunk.position, { x: 3, y: 1.5, z: 2 }, 1e-9) &&
      qclose(frames.trunk.rotation, input.placement.rotation, 1e-9),
  );

  const expected: readonly ITipExpectation[] = [
    {
      hinge: input.branches[0],
      anchor: { x: 4, y: 2.5, z: 2 },
      vertical: 1,
      depth: 0,
      sign: -1,
    },
    {
      hinge: input.branches[1],
      anchor: { x: 2, y: 4.5, z: 0 },
      vertical: Math.sqrt(3) / 2,
      depth: 0.5,
      sign: 1,
    },
  ];
  for (const { hinge, anchor, vertical, depth, sign } of expected) {
    const { length, radius, stiffness } = hinge.branch;
    // The shear is linear with an 8 m/s mean at 4 m. Both rest directions
    // are perpendicular to it, so the full midpoint velocity loads the beam.
    // The cylindrical cantilever's tip slope is q L^3 / (6 E I).
    const speed: number = 2 * (anchor.y + (length / 2) * vertical);
    const load: number = AutoMovieEngineAir.DENSITY * radius * speed ** 2;
    const inertia: number = (Math.PI * radius ** 4) / 4;
    const turn: number = Math.atan(
      (load * length ** 3) / (6 * stiffness * inertia),
    );
    const along: number = length * Math.cos(turn);
    TestValidator.predicate(
      `the displayed ${hinge.link} tip follows its own beam and signed hinge`,
      vclose(frames[hinge.link].position, anchor, 1e-9) &&
        vclose(
          tip(frames[hinge.link], length),
          {
            x: anchor.x + length * Math.sin(turn),
            y: anchor.y + vertical * along,
            z: anchor.z + depth * along,
          },
          1e-9,
        ) &&
        nclose(pose.travels[hinge.link]!, (sign * turn * 180) / Math.PI, 1e-9),
    );
  }

  let seedReads: number = 0;
  const wind: IAutoMovieWind = {
    ...input.wind,
    gusts: {
      intensity: 0.2,
      length: 4,
      get seed(): string {
        ++seedReads;
        return "orchard";
      },
    },
  };
  const combined: (t: number) => Frames = display(admitted({ ...input, wind }));
  TestValidator.equals("one seeded field for two hinges", seedReads, 1);
  const singles: IIsolatedBranch[] = input.branches.map(
    (hinge): IIsolatedBranch => {
      const other: Link = hinge.link === "low" ? "high" : "low";
      const plan: ReturnType<typeof AutoMovieMotionProp.vegetationPose<Link>> =
        AutoMovieMotionProp.vegetationPose({
          ...input,
          ...hinge,
          entity: changeBone(input.entity, other, { joint: { type: "fixed" } }),
          wind,
        });
      if (!plan.success) throw new Error(plan.fix);
      return { hinge, at: display(plan.value) };
    },
  );
  TestValidator.equals(
    "two isolated preparations each read the seed",
    seedReads - 1,
    2,
  );

  const earlier: number = 3.2;
  const later: number = 6.1;
  const first: Frames = combined(earlier);
  const last: Frames = combined(later);
  const reverse: (t: number) => Frames = display(
    admitted({
      ...input,
      wind: {
        ...input.wind,
        gusts: { intensity: 0.2, length: 4, seed: "orchard" },
      },
    }),
  );
  const reverseLast: Frames = reverse(later);
  const reverseFirst: Frames = reverse(earlier);
  const different: Frames = display(
    admitted({
      ...input,
      wind: { ...input.wind, gusts: { intensity: 0.2, length: 4, seed: "field" } },
    }),
  )(later);
  for (const { hinge, at } of singles) {
    const { link } = hinge;
    const { length } = hinge.branch;
    TestValidator.predicate(
      `seed and read order at both displayed ${link} times`,
      !vclose(tip(first[link], length), tip(last[link], length), 1e-8) &&
        !vclose(tip(different[link], length), tip(last[link], length), 1e-8) &&
        vclose(tip(reverseFirst[link], length), tip(first[link], length), 0) &&
        vclose(tip(reverseLast[link], length), tip(last[link], length), 0),
    );
    for (const [time, clamped] of [
      [later, later],
      [earlier, earlier],
      [1, input.start],
      [9, input.end],
    ] as const) {
      const sampled: IAutoMovieVector3 = tip(combined(time)[link], length);
      TestValidator.predicate(
        `shared and isolated ${link} agree at film second ${time}`,
        vclose(sampled, tip(combined(clamped)[link], length), 0) &&
          vclose(sampled, tip(at(clamped)[link], length), 1e-9),
      );
    }
  }
  TestValidator.equals(
    "display playback never prepares the wind again",
    seedReads,
    3,
  );

  const refusals: readonly IRefusalExpectation[] = [
    {
      change: { branches: [input.branches[0], input.branches[0]] },
      type: "duplicate",
      axis: "branches[1].link",
    },
    {
      change: { entity: changeBone(input.entity, "high", { parent: "low" }) },
      type: "non-sibling",
      axis: "branches[1].link",
    },
    {
      change: {
        entity: changeBone(input.entity, "high", { joint: { type: "fixed" } }),
      },
      type: "hinge",
      axis: "branches[1].link",
    },
    {
      change: {
        entity: changeBone(input.entity, "high", {
          joint: { type: "continuous", axis: { x: 0, y: 0, z: 1 } },
        }),
      },
      type: "hinge",
      axis: "branches[1].link.axis",
    },
    {
      change: {
        entity: changeBone(input.entity, "trunk", {
          joint: { type: "continuous", axis: { x: 1, y: 0, z: 0 } },
        }),
      },
      type: "hinge",
      axis: "branches",
    },
    {
      change: {
        branches: [
          input.branches[0],
          {
            ...input.branches[1],
            branch: { ...input.branches[1].branch, length: 0 },
          },
        ],
      },
      type: "branch",
      axis: "branches[1].branch.length",
    },
    { change: { end: 2 }, type: "clock", axis: "end" },
  ];
  for (const { change, type, axis } of refusals) {
    const result: Output = AutoMovieMotionProp.vegetationSiblingPose({
      ...input,
      ...change,
    });
    TestValidator.predicate(
      `${type} at ${axis}`,
      !result.success && result.type === type && result.axis === axis,
    );
  }
}
type Link = "root" | "trunk" | "low" | "high";
type Input = AutoMovieMotionProp.IVegetationSiblingPose<Link>;
type Output = ReturnType<typeof AutoMovieMotionProp.vegetationSiblingPose<Link>>;

type Frames = Readonly<Record<Link, IAutoMovieRigidTransform>>;

interface ITipExpectation {
  hinge: AutoMovieMotionProp.IVegetationHinge<Link>;
  anchor: IAutoMovieVector3;
  vertical: number;
  depth: number;
  sign: number;
}

interface IIsolatedBranch {
  hinge: AutoMovieMotionProp.IVegetationHinge<Link>;
  at: (t: number) => Frames;
}

interface IRefusalExpectation {
  change: Partial<Input>;
  type: Exclude<Output, { success: true }>["type"];
  axis: string;
}

function orchard(): Input {
  const fixed: IAutoMovieJoint = { type: "fixed" };
  const bones: IAutoMovieArticulatedRig<Link>["bones"] = [
    { bone: "root", parent: null, rest: rest(0, 0, 0), joint: fixed },
    { bone: "trunk", parent: "root", rest: rest(0, 0.5, 0), joint: fixed },
    {
      bone: "high",
      parent: "trunk",
      rest: rest(2, 3, -1, 30),
      joint: {
        type: "revolute",
        axis: { x: 1, y: 0, z: 0 },
        limit: { type: "range", min: -90, max: 90 },
      },
    },
    {
      bone: "low",
      parent: "trunk",
      rest: rest(0, 1, 1),
      joint: { type: "continuous", axis: { x: -1, y: 0, z: 0 } },
    },
  ];
  const low: AutoMovieMotionProp.IVegetationHinge<Link>["branch"] = {
    length: 1.8,
    radius: 0.05,
    tip: 0.05,
    stiffness: 4e6,
    density: 600,
    leaves: 0,
    damping: 0.2,
  };
  return {
    entity: {
      id: "orchard-siblings",
      profile: null,
      rig: { id: "orchard-siblings", bones },
      bodies: [],
      sites: [],
      slots: [],
      effectors: [],
    },
    placement: {
      position: { x: 3, y: 1, z: 2 },
      rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
        90,
      ),
    },
    branches: [
      { link: "low", branch: low },
      { link: "high", branch: { ...low, length: 2.4, stiffness: 6e6 } },
    ],
    wind: { mean: { x: 8, y: 0, z: 0 }, shear: { height: 4, exponent: 1 } },
    start: 3,
    end: 7,
  };
}

function rest(
  x: number,
  y: number,
  z: number,
  tilt: number = 0,
): IAutoMovieArticulatedRig.IBone<Link>["rest"] {
  return {
    translation: { x, y, z },
    rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(
      tilt,
    ),
    scale: { x: 1, y: 1, z: 1 },
  };
}

function changeBone(
  entity: IAutoMovieEntity<Link>,
  link: Link,
  change: Partial<IAutoMovieArticulatedRig.IBone<Link>>,
): IAutoMovieEntity<Link> {
  return {
    ...entity,
    rig: {
      ...entity.rig,
      bones: entity.rig.bones.map((bone) =>
        bone.bone === link ? { ...bone, ...change } : bone,
      ),
    },
  };
}

function admitted(input: Input): IAutoMovieMotionEntityPlan<Link> {
  const result: Output = AutoMovieMotionProp.vegetationSiblingPose(input);
  if (!result.success) throw new Error(`${result.axis}: ${result.fix}`);
  return result.value;
}

function display(plan: IAutoMovieMotionEntityPlan<Link>): (t: number) => Frames {
  const shown: IAutoMovieEntity.IPrepared<Link, string> =
    AutoMovieEngineEntity.prepare(plan.entity);
  return (t: number): Frames => shown.pose(plan.pose(t)).links;
}

function tip(frame: IAutoMovieRigidTransform, length: number): IAutoMovieVector3 {
  return AutoMovieEngineRigidTransform.preparePoint(frame)({
    x: 0,
    y: length,
    z: 0,
  });
}
