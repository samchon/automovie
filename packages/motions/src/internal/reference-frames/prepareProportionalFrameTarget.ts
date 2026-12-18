import {
  AutoMovieCoreMath,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { HUMAN_LEVEL_STANCE } from "../motion-compiler/composition/HUMAN_LEVEL_STANCE";
import type { EntityStage } from "./EntityStage";
import type { HumanFrameAtResult } from "./HumanFrameAtResult";
import { IDENTITY } from "./IDENTITY";
import { humanFrameHeading } from "./humanFrameHeading";
import { humanFrameTurn } from "./humanFrameTurn";
import { measureFrameTargetDistance } from "./measureFrameTargetDistance";
import { prepareDerivedFrameTarget } from "./prepareDerivedFrameTarget";
import { prepareRefusedFrameTarget } from "./prepareRefusedFrameTarget";
import { settleFrameTargetAngle } from "./settleFrameTargetAngle";
import { squareHumanFrameVector } from "./squareHumanFrameVector";

/**
 * Place a frame beside another at distances in a performer's own measures.
 *
 * The distances and turns are settled once. Each component runs along one of the
 * chosen axes, from its own origin or from the target's.
 *
 * @param stage Binds a target that this one names.
 */
export function prepareProportionalFrameTarget(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTargetProportional,
  stage: (target: IAutoMovieMotionFrameTarget) => EntityStage,
): EntityStage {
  const stages: EntityStage[] = [stage(target.of)];
  /** The place of a target among the frames read, or the place of `of`. */
  function enlist(other: IAutoMovieMotionFrameTarget | undefined): number {
    return other === undefined ? 0 : stages.push(stage(other)) - 1;
  }
  const components: { axis: IAutoMovieVector3; from: number; metres: number }[] =
    [];
  for (const name of ["x", "y", "z"] as const) {
    const metres: IAutoMovieResult<number, IAutoMovieMotionError, null> =
      measureFrameTargetDistance(context, `target.${name}`, target[name] ?? {});
    if (!metres.success)
      return prepareRefusedFrameTarget(context.subject, metres);
    components.push({
      axis: { x: 0, y: 0, z: 0, [name]: 1 },
      from: enlist(target[name]?.from),
      metres: metres.value,
    });
  }
  const yaw: ReturnType<typeof settleFrameTargetAngle> = settleFrameTargetAngle(
    context,
    "target.yaw",
    target.yaw ?? 0,
  );
  if (!yaw.success) return prepareRefusedFrameTarget(context.subject, yaw);
  const pitch: ReturnType<typeof settleFrameTargetAngle> =
    settleFrameTargetAngle(context, "target.pitch", target.pitch ?? 0);
  if (!pitch.success) return prepareRefusedFrameTarget(context.subject, pitch);
  const facing: IAutoMovieResult<IAutoMovieQuaternion, IAutoMovieMotionError, null> =
    face(context, target.facing);
  if (!facing.success) return prepareRefusedFrameTarget(context.subject, facing);
  const turn: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
    facing.value,
    AutoMovieCoreQuaternion.multiply(
      humanFrameTurn(yaw.value),
      AutoMovieCoreQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(
        pitch.value,
      ),
    ),
  );
  const toward: number = enlist(target.toward);

  return prepareDerivedFrameTarget(
    stages,
    () =>
      (
        frames: readonly IAutoMovieRigidTransform[],
        film: number,
      ): ReturnType<HumanFrameAtResult> => {
        const axes: IAutoMovieQuaternion | null = orient(
          context,
          target.axes ?? "of",
          frames[0]!,
          toward === 0 ? undefined : frames[toward]!.position,
        );
        if (axes === null)
          return refuseHumanMotion({
            kind: "parameter",
            axis: "target.toward",
            value: target.toward,
            performer: context.subject,
            reason: "the place to face lies straight above or below the target",
            fix: "face a place that lies to one side of the target",
          }, film);
        return {
          success: true,
          value: {
            position: components.reduce(
              (
                sum: IAutoMovieVector3,
                { axis, from, metres }: (typeof components)[number],
              ): IAutoMovieVector3 => {
                const along: IAutoMovieVector3 =
                  AutoMovieCoreQuaternion.rotateVector(axes, axis);
                return AutoMovieCoreVector3.addScaled(
                  sum,
                  along,
                  metres +
                    AutoMovieCoreVector3.dot(
                      AutoMovieCoreVector3.subtract(
                        frames[from]!.position,
                        frames[0]!.position,
                      ),
                      along,
                    ),
                );
              },
              frames[0]!.position,
            ),
            rotation: AutoMovieCoreQuaternion.multiply(axes, turn),
          },
        };
      },
  );
}

/** The axes the components run along, or null where none face the place. */
function orient(
  context: IAutoMovieMotionHumanActionContext,
  axes: NonNullable<IAutoMovieMotionFrameTargetProportional["axes"]>,
  of: IAutoMovieRigidTransform,
  toward: IAutoMovieVector3 | undefined,
): IAutoMovieQuaternion | null {
  if (toward !== undefined)
    return toward.x === of.position.x && toward.z === of.position.z
      ? null
      : level({
          x: toward.x - of.position.x,
          y: 0,
          z: toward.z - of.position.z,
        });
  switch (axes) {
    case "of":
      return of.rotation;
    case "world":
      return IDENTITY;
    case "heading":
      return humanFrameTurn(humanFrameHeading(of.rotation));
    case "stance": {
      const { feet, posture }: typeof context.entry = context.entry;
      const across: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
        feet.left.ankle,
        feet.right.ankle,
      );
      const ahead: number = AutoMovieCoreVector3.dot(
        across,
        AutoMovieCoreVector3.fromHeading(posture.yaw),
      );
      return Math.abs(ahead) <= HUMAN_LEVEL_STANCE
        ? humanFrameTurn(posture.yaw)
        : level(AutoMovieCoreVector3.scale(across, Math.sign(ahead)));
    }
  }
}

/** Level axes whose +Z runs along a direction on the floor. */
function level({ x, z }: IAutoMovieVector3): IAutoMovieQuaternion {
  return humanFrameTurn((Math.atan2(x, z) * 180) / Math.PI);
}

/** The attitude that two directions state, the exact one kept. */
function face(
  context: IAutoMovieMotionHumanActionContext,
  facing: IAutoMovieMotionFrameTargetProportional.IFacing | undefined,
): IAutoMovieResult<IAutoMovieQuaternion, IAutoMovieMotionError, null> {
  if (facing === undefined) return { success: true, value: IDENTITY };
  const { exact = "z" }: IAutoMovieMotionFrameTargetProportional.IFacing = facing;
  const kept: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(facing[exact]);
  const other: IAutoMovieVector3 = squareHumanFrameVector(
    AutoMovieCoreVector3.normalize(facing[exact === "z" ? "y" : "z"]),
    kept,
  );
  if (!(AutoMovieCoreVector3.length(other) > Number.EPSILON))
    return refuseHumanMotion({
      kind: "parameter",
      axis: "target.facing",
      value: facing,
      performer: context.subject,
      reason: "the two directions are parallel or have no length, so they state no attitude",
      fix: "give +Y and +Z two directions that cross",
    });
  const near: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(other);
  const [y, z]: [IAutoMovieVector3, IAutoMovieVector3] =
    exact === "z" ? [near, kept] : [kept, near];
  return {
    success: true,
    value: AutoMovieCoreMath.quaternionFromBasis(
      AutoMovieCoreVector3.cross(y, z),
      y,
      z,
    ),
  };
}
