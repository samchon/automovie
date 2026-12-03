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
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionProp } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * A placed branch shows its prepared wind bend through the actual rig hinge.
 *
 * Scenarios:
 *
 * 1. Constant crosswind turns a branch toward +X with its model origin and hinge
 *    fixed. The entity's quarter-turn places its hinge opposite the bend axis.
 * 2. Gusts change the displayed angle across the film window. Reordering reads
 *    preserves the seeded pose, and reads outside the window hold its ends.
 * 3. Cross-axis, fixed and narrowly limited hinges refuse, as does a reversed
 *    film window.
 *
 * @evidence contracts/development/common.md#meaningful-documentation States the fixed placement, axis direction, film holds and refusal cases.
 * @evidence contracts/development/testing.md#behavioral-verification Poses the public entity plan through the Engine entity reader and checks the placed branch tip and hinge.
 * @evidence contracts/development/testing.md#independent-expectations The uniform-load cantilever slope gives the steady hinge angle. The root yaw and local hinge offset determine its world position and required sign.
 */
export function test_motions_entity_prop_vegetation_pose(): void {
  const placement: IAutoMovieRigidTransform = {
    position: { x: 3, y: 1, z: 2 },
    rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
      90,
    ),
  };
  const hinge: IAutoMovieJoint = {
    type: "continuous",
    axis: { x: -1, y: 0, z: 0 },
  };
  const input: Input = {
    entity: tree(hinge),
    placement,
    link: "branch",
    branch: {
      length: 1.8,
      radius: 0.05,
      tip: 0.05,
      stiffness: 4e6,
      density: 600,
      leaves: 0,
      damping: 0.2,
    },
    wind: { mean: { x: 8, y: 0, z: 0 } },
    start: 3,
    end: 7,
  };
  const plan: IAutoMovieMotionEntityPlan<Link> = admitted(input);
  const display: ReturnType<typeof AutoMovieEngineEntity.prepareReader<Link>> =
    AutoMovieEngineEntity.prepareReader(plan);
  const branch: (t: number) => IAutoMovieRigidTransform = display.link(
    "branch",
  );
  const anchor: IAutoMovieVector3 = { x: 4, y: 2, z: 2 };

  // A cylindrical cantilever under a uniform transverse drag load has tip
  // slope q L³ / (6 EI). The rigid link shows that tangent through its hinge.
  const length: number = input.branch.length;
  const radius: number = input.branch.radius;
  const load: number = AutoMovieEngineAir.DENSITY * radius * 8 ** 2;
  const inertia: number = Math.PI * radius ** 4 / 4;
  const theta: number = Math.atan(
    (load * length ** 3) / (6 * input.branch.stiffness * inertia),
  );
  const tip: IAutoMovieVector3 = {
    x: anchor.x + length * Math.sin(theta),
    y: anchor.y + length * Math.cos(theta),
    z: anchor.z,
  };
  for (const t of [6, 3, 8, 2, 5]) {
    TestValidator.predicate(
      `placed branch at film second ${t}`,
      vclose(display.root(t).position, placement.position, 1e-9) &&
        vclose(branch(t).position, anchor, 1e-9) &&
        vclose(
          AutoMovieEngineRigidTransform.preparePoint(branch(t))({
            x: 0,
            y: length,
            z: 0,
          }),
          tip,
          1e-9,
        ) &&
        nclose(plan.pose(t).travels.branch!, -theta * 180 / Math.PI, 1e-9),
    );
  }

  function sway(seed: string): (t: number) => IAutoMovieVector3 {
    const gust: IAutoMovieMotionEntityPlan<Link> = admitted({
      ...input,
      wind: { ...input.wind, gusts: { intensity: 0.2, length: 4, seed } },
    });
    const read: (t: number) => IAutoMovieRigidTransform =
      AutoMovieEngineEntity.prepareReader(gust).link("branch");
    return (t: number): IAutoMovieVector3 =>
      AutoMovieEngineRigidTransform.preparePoint(read(t))({
        x: 0,
        y: length,
        z: 0,
      });
  }
  const gust: (t: number) => IAutoMovieVector3 = sway("orchard");
  const late: IAutoMovieVector3 = gust(6.1);
  const early: IAutoMovieVector3 = gust(3.2);
  TestValidator.predicate(
    "gust changes the displayed tip within the film span",
    !vclose(late, early, 1e-8),
  );
  TestValidator.predicate(
    "same seed replays the same tip at the same seconds",
    vclose(gust(6.1), late, 0) && vclose(sway("orchard")(3.2), early, 0),
  );
  TestValidator.predicate(
    "changing the wind seed changes the tip",
    !vclose(sway("field")(6.1), late, 1e-8),
  );
  TestValidator.predicate(
    "gust plan holds its endpoints",
    vclose(gust(2), gust(3), 0) && vclose(gust(8), gust(7), 0),
  );

  const limit: IAutoMovieJoint = {
    type: "revolute",
    axis: hinge.axis,
    limit: { type: "range", min: -20, max: 20 },
  };
  for (const { changed, axis } of [
    {
      changed: {
        entity: tree({ type: "continuous", axis: { x: 0, y: 0, z: 1 } }),
      },
      axis: "link.axis",
    },
    { changed: { entity: tree({ type: "fixed" }) }, axis: "link" },
    { changed: { entity: tree(limit) }, axis: "link" },
    { changed: { start: 9 }, axis: "end" },
  ]) {
    const result: Output = AutoMovieMotionProp.vegetationPose({
      ...input,
      ...changed,
    });
    TestValidator.predicate(
      `typed refusal at ${axis}`,
      !result.success &&
        result.axis === axis &&
        result.type === (axis === "end" ? "clock" : "hinge"),
    );
  }
}
type Link = "root" | "branch";
type Input = AutoMovieMotionProp.IVegetationPose<Link>;

type Output = ReturnType<typeof AutoMovieMotionProp.vegetationPose<Link>>;

function admitted(input: Input): IAutoMovieMotionEntityPlan<Link> {
  const result: Output = AutoMovieMotionProp.vegetationPose(input);
  if (!result.success) throw new Error(`${result.axis}: ${result.fix}`);
  return result.value;
}

function tree(joint: IAutoMovieJoint): IAutoMovieEntity<Link> {
  const bones: IAutoMovieArticulatedRig.IBone<Link>[] = [
    {
      bone: "root",
      parent: null,
      rest: {
        translation: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      },
      joint: { type: "fixed" },
    },
    {
      bone: "branch",
      parent: "root",
      rest: {
        translation: { x: 0, y: 1, z: 1 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      },
      joint,
    },
  ];
  return {
    id: "orchard-branch",
    profile: null,
    rig: { id: "orchard-branch", bones },
    bodies: [],
    sites: [],
    slots: [],
    effectors: [],
  };
}
