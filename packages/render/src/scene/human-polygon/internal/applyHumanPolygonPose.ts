import type {
  IAutoMovieHumanBonePlacement,
  IAutoMovieHumanSkeleton,
} from "@automovie/interface";
import type * as THREE from "three";

/*
 * Apply one complete evaluated body-frame pose to the actual flat polygon
 * groups and their diagnostics. Each local probe is a registered rest point
 * minus its bone's rest joint; the actor parent transform composes once.
 *
 * A chest compression `c` (`IAutoMovieHumanSkeleton.IOutput.compression`)
 * flattens the chest's groups front to back about their back surface: the
 * registered frame's +X is the body's forward, so each chest group scales
 * by `(D - c) / D` along its own X, `D` the chest's depth (twice its girth
 * radius), and moves `c / 2` back along it, so the back stays where it lies
 * and only the front comes in by `c`. No other group moves, so the neck, the
 * shoulders and the head hold still. Without a compression every group is at
 * unit scale.
 */
export function applyHumanPolygonPose(
  object: THREE.Group,
  bindings: ReadonlyMap<string, readonly THREE.Object3D[]>,
  required: readonly string[],
  output: Pick<
    Pick<IAutoMovieHumanSkeleton.IOutput, "bones" | "posed" | "compression">,
    "posed" | "compression"
  >,
  chestDepth?: number,
): void {
  const placements: Map<string, IAutoMovieHumanBonePlacement> = new Map();
  for (const placement of output.posed) {
    const p: IAutoMovieHumanBonePlacement["position"] = placement.position;
    const q: IAutoMovieHumanBonePlacement["rotation"] = placement.rotation;
    if (
      placements.has(placement.bone) ||
      p.length !== 3 ||
      q.length !== 4 ||
      Math.abs(q[0] ** 2 + q[1] ** 2 + q[2] ** 2 + q[3] ** 2 - 1) > 1e-6
    )
      throw new Error(
        `Invalid or duplicate polygon placement: ${placement.bone}`,
      );
    placements.set(placement.bone, placement);
  }
  for (const bone of required)
    if (!placements.has(bone))
      throw new Error(`Missing polygon placement: ${bone}`);

  const compression: number =
    chestDepth === undefined || !(chestDepth > 0)
      ? 0
      : Math.min(chestDepth, Math.max(0, output.compression ?? 0));
  for (const [bone, targets] of bindings) {
    const placement: IAutoMovieHumanBonePlacement = placements.get(bone)!;
    const flattened: boolean = bone === CHEST && compression > 0;
    for (const target of targets) {
      target.position.set(...placement.position);
      target.quaternion.set(...placement.rotation);
      if (flattened) {
        // Back along the group's own forward axis by half the compression.
        const [x, y, z, w] = placement.rotation;
        target.position.x -= (compression / 2) * (1 - 2 * (y * y + z * z));
        target.position.y -= (compression / 2) * (2 * (x * y + w * z));
        target.position.z -= (compression / 2) * (2 * (x * z - w * y));
        target.scale.set((chestDepth! - compression) / chestDepth!, 1, 1);
      } else target.scale.set(1, 1, 1);
      target.updateMatrix();
    }
  }
  object.updateWorldMatrix(true, true);
}

/*
 * The bone whose groups draw the chest wall.
 */
const CHEST: string = "chest";
