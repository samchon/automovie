import { AutoMovieGeometryRigOperations } from "@automovie/geometry";
import type {
  IAutoMovieExpressionJoint,
  IAutoMovieJointAxes,
  IAutoMoviePose,
  IAutoMovieResolvedRig,
  IAutoMovieRestFrame,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import type { IStagedHelpers } from "./IStagedHelpers";
import type { IStagedJoint } from "./IStagedJoint";
import { stagedJointAxes } from "./stagedJointAxes";

/**
 * Prepare the helpers of a skeleton that no link of the rig carries.
 *
 * The channels of the rig move them as the model states it, and they follow the
 * bones, close and rest on their floors as the skeleton states it. A motion whose
 * channel the rig does not have moves nothing.
 *
 * @param motions What the channels move, `IAutoMovieModel.expressionJoints`.
 * @param rests What the rest of a joint is in clinical angles, by its id.
 * @returns `null` for a skeleton without such a helper.
 */
export function prepareStagedHelpers({ rig, skeleton, joints, rests, motions }: {
  readonly rig: IAutoMovieResolvedRig;
  readonly skeleton: Pick<IAutoMovieSkeleton, "id" | "bones" | "helpers" | "drivers" | "floors">;
  readonly joints: readonly IStagedJoint[];
  readonly rests: Readonly<Record<string, IAutoMovieRestFrame | undefined>>;
  readonly motions: readonly IAutoMovieExpressionJoint[];
}): IStagedHelpers | null {
  const { helpers = [], drivers = [] } = skeleton;
  const links: ReadonlySet<string> = new Set(
    rig.links.map(({ id }): string => id),
  );
  const loose: ReadonlySet<string> = new Set(
    helpers.map(({ bone }): string => bone).filter((bone): boolean => !links.has(bone)),
  );
  if (!loose.size) return null;

  const numbers: ReadonlyMap<string, number> = new Map(
    rig.coordinates.flatMap(({ of, motion }, i) => motion === "channel" ? [[of, i] as const] : []),
  );
  const moved = motions.flatMap((motion) => {
    const coordinate: number | undefined = numbers.get(motion.channel);
    return coordinate === undefined || !loose.has(motion.joint)
      ? []
      : [{ motion, coordinate }];
  });
  /** The bones whose turns move a helper. */
  const sources: ReadonlySet<string> = new Set([
    ...helpers.flatMap(({ follow }): readonly string[] => follow ? [follow.source] : []),
    ...drivers.map(({ source }): string => source),
  ]);
  const axes: Partial<Record<string, IAutoMovieJointAxes>> = Object.fromEntries(
    joints.flatMap(({ id, axes: own }): readonly (readonly [string, IAutoMovieJointAxes])[] => {
      const basis: IAutoMovieJointAxes | null = stagedJointAxes(own);
      return basis ? [[id, basis]] : [];
    }),
  );
  const add: ReturnType<typeof AutoMovieGeometryRigOperations.prepareAddJointMotions> =
    AutoMovieGeometryRigOperations.prepareAddJointMotions(
      skeleton,
      moved.map(({ motion }): IAutoMovieExpressionJoint => motion),
    );
  const follow: (pose: IAutoMoviePose) => IAutoMoviePose =
    AutoMovieGeometryRigOperations.prepareResolveHelperFollow(
      skeleton,
      axes,
      rests as Partial<Record<string, IAutoMovieRestFrame>>,
    );
  return {
    loose,
    channels: new Set(moved.map(({ motion }): string => motion.channel)),
    coordinates: new Set([
      ...moved.map(({ coordinate }): number => coordinate),
      ...rig.coordinates.flatMap(({ link }, i): readonly number[] =>
        sources.has(rig.links[link]?.id ?? "") ? [i] : [],
      ),
    ]),
    complete: (pose, values): IAutoMoviePose => {
      const { helpers: placed = [] }: IAutoMoviePose = follow(
        add(pose, moved.map(({ coordinate }): number => values[coordinate]!)),
      );
      return {
        ...pose,
        // The rig has placed its own links already.
        helpers: [
          ...(pose.helpers ?? []),
          ...placed.filter(({ bone }): boolean => loose.has(bone)),
        ],
      };
    },
  };
}
