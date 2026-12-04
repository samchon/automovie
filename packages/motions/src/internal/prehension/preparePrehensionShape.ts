import type { AutoMovieHumanoidBone } from "@automovie/interface";
import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import { prepareHumanShapeBlend } from "../../posture/internal/prepareHumanShapeBlend";

/*
 * The finger angles of a grasp at a share of its transport: from the entry
 * shape to the open pre-shape by the peak share, then closing onto the grasp
 * by the end, each phase on a minimum-jerk profile so the digits start and
 * stop smoothly. Both phases' blends are prepared once.
 * Parameter shapes: The entry, pre-shape and grasp angles of the hand's digits,
 * clinical degrees; unchanged through the plan.
 * Parameter peak: The share of the peak aperture.
 * Returns: The angles at a share of the transport, clamped to [0, 1], fresh
 * tuples.
 */
export function preparePrehensionShape(
  shapes: Readonly<
    Record<
      ShapesEntryItem,
      Partial<
        Record<AutoMovieHumanoidBone, readonly [number, number, number]>
      >
    >
  >,
  peak: number,
): (
  ratio: number,
) => Partial<Record<AutoMovieHumanoidBone, readonly [number, number, number]>> {
  const opening: ReturnType<typeof prepareHumanShapeBlend> =
    prepareHumanShapeBlend(shapes.entry, shapes.open);
  const closing: ReturnType<typeof prepareHumanShapeBlend> =
    prepareHumanShapeBlend(shapes.open, shapes.closed);
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (
    ratio: number,
  ): Partial<
    Record<AutoMovieHumanoidBone, readonly [number, number, number]>
  > => {
    const s: number = Math.min(1, Math.max(0, ratio));
    const opens: boolean = s <= peak;
    const w: number = opens
      ? share(s / peak)
      : share((s - peak) / (1 - peak));
    const blend: ReturnType<typeof prepareHumanShapeBlend> = opens
      ? opening
      : closing;
    return blend(w);
  };
}

/*
 * The alternatives of `ShapesEntryItem`'s site.
 */
type ShapesEntryItem = "entry" | "open" | "closed";
