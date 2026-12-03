import {
  AutoMovieEngineMotionRetargeting,
  type IAutoMovieEngineMotionRetargetChains as Chains,
} from "@automovie/engine";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

/**
 * Pins four independent foot plants under pelvis travel.
 *
 * Scenarios:
 * 1. A moving pelvis passes over four bent legs whose source feet stand still.
 * 2. A backwards read preserves every world-space foot anchor.
 * 3. An unknown chain bone refuses before sampling.
 */
export function test_engine_motion_retarget_quadruped_plants(): void {
  const bones: Chains.IBone[] = [
    { id: "body", parent: null, rest: frame(0, 1, 0) },
  ];
  const chains: Chains.IChain[] = [];
  for (const [i, x, z] of [
    [0, -1, -1],
    [1, 1, -1],
    [2, -1, 1],
    [3, 1, 1],
  ] as const) {
    const ids = ["hip", "knee", "toe"].map((part) => part + i);
    bones.push(
      { id: ids[0]!, parent: "body", rest: frame(x, 0, z) },
      { id: ids[1]!, parent: ids[0]!, rest: frame(0.3, -0.5, 0) },
      { id: ids[2]!, parent: ids[1]!, rest: frame(-0.3, -0.5, 0) },
    );
    chains.push({ name: "leg" + i, source: ids, target: ids });
  }
  const names = chains.map((c) => c.name);
  const props: Chains.IProps = {
    source: bones,
    target: bones,
    chains,
    duration: 1,
    rate: 4,
    operations: [
      { type: "pelvis", source: "body", target: "body" },
      { type: "fk" },
      { type: "ik", chains: names },
      { type: "plant", chains: names, speed: 1e-8, blend: 0 },
    ],
    pose: (t) => ({
      bones: bones.map((bone, i) =>
        i === 0
          ? frame(t * 0.1, 1, 0)
          : bone.parent === "body"
            ? frame(bone.rest.position.x - t * 0.1, 0, bone.rest.position.z)
            : bone.rest,
      ),
    }),
  };
  const result = AutoMovieEngineMotionRetargeting.retargetChains(props);
  if (!result.success) throw new Error(result.fix);
  if (result.value.plants.length !== 4)
    throw new Error("Expected four held feet.");
  for (const t of [0.83, 0.15, 1]) {
    const pose = result.value.at(t);
    for (let leg = 0; leg < 4; ++leg) {
      let x = pose.bones[0]!.position.x,
        y = 1,
        angle = 0;
      for (const local of pose.bones.slice(1 + 3 * leg, 4 + 3 * leg)) {
        x +=
          Math.cos(angle) * local.position.x -
          Math.sin(angle) * local.position.y;
        y +=
          Math.sin(angle) * local.position.x +
          Math.cos(angle) * local.position.y;
        angle += 2 * Math.atan2(local.rotation.z, local.rotation.w);
      }
      if (Math.hypot(x - (leg % 2 ? 1 : -1), y) > 0.001)
        throw new Error("A planted toe moved by more than one millimetre.");
    }
  }
  const invalid = AutoMovieEngineMotionRetargeting.retargetChains({
    ...props,
    chains: [{ name: "leg", source: ["missing"], target: ["body"] }],
  });
  if (invalid.success || invalid.type !== "chains")
    throw new Error("Unknown bone admitted.");
}

function frame(x: number, y: number, z: number): IAutoMovieRigidTransform {
  return { position: { x, y, z }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
}
