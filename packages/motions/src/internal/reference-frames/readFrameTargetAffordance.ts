import type {
  IAutoMovieAffordance,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieResult,
} from "@automovie/interface";

import { readHumanPropBinding } from "../human-performance-reading/readHumanPropBinding";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";

/**
 * Find the affordance that a target names, with the size the target reads.
 *
 * @param size The dimension that the place is measured by.
 */
export function readFrameTargetAffordance<Size extends "length" | "depth">(
  context: Pick<IAutoMovieMotionHumanActionContext, "prop" | "subject">,
  target: { entity?: string; site: string },
  size: Size,
): IAutoMovieResult<IAutoMovieAffordance & Record<Size, number>, IAutoMovieMotionError, null> {
  const bound: ReturnType<typeof readHumanPropBinding> = readHumanPropBinding(
    { prop: context.prop },
    target.entity ?? context.subject,
  );
  if (!bound.success) return bound;
  const site: IAutoMovieAffordance | undefined =
    bound.value.prop.affordances?.find(
      ({ id }: IAutoMovieAffordance): boolean => id === target.site,
    );
  const measured: number | undefined = site?.[size];
  return site !== undefined && measured !== undefined
    ? {
        ...bound,
        value: { ...site, [size]: measured } as IAutoMovieAffordance &
          Record<Size, number>,
      }
    : refuseHumanMotion({
        kind: "affordance",
        axis: "target.site",
        value: target.site,
        performer: context.subject,
        reason:
          site === undefined
            ? `${target.entity ?? context.subject} has no site ${target.site}`
            : `the site ${target.site} declares no ${size}`,
        fix: `name a site that declares its ${size}`,
      });
}
