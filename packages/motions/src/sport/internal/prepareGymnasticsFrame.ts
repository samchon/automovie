import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanDigitGoal,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import type { IPreparedGymnasticsFrame } from "./IPreparedGymnasticsFrame";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";
import { prepareHumanColliderMinima } from "../../posture/internal/prepareHumanColliderMinima";
import { humanColliderBones } from "../../posture/internal/humanColliderBones";

/*
 * Bind one unchanged body's mass/collider demand for changing joint-only flight
 * queries. Each query shares its actual canonical geometry between COM
 * placement and an optional floor reading, then releases that frame.
 * Parameter body: The plan's unchanged body.
 * Parameter model: The plan's unchanged physical mass model.
 * Returns: A reader of original joint-only demands and desired world COM in
 * metres, optionally borrowing its synchronous parent's exact FK source and
 * genuine ROM projector. Each result owns fresh COM-placed raw demands and a
 * floor reader of that same articulation.
 * At query time when limb/digit goals or a separate whole-body
 * rotation make the shape depend on its translation.
 */
export function prepareGymnasticsFrame(
  body: IAutoMovieMotionHumanBody,
  model: IAutoMovieResolveCenterOfMass.IModel,
): (...query: Query) => IPreparedGymnasticsFrame {
  const place: ReturnType<typeof preparePlacement> = preparePlacement(
    body,
    model,
    true,
  );
  const minimum: ReturnType<typeof prepareHumanColliderMinima> =
    prepareHumanColliderMinima(body);
  return (...query: Query): IPreparedGymnasticsFrame => {
    const { posture, bones }: IPlacement = place(...query);
    return { posture, floor: (): number => -minimum(bones)[0]! };
  };
}

/*
 * Prepared readers for the actual observations a flight and landing need.
 */
export namespace prepareGymnasticsFrame {
  /*
   * Bind only the mass-bearing bones for a query that does not test landing.
   */
  export function mass(
    body: IAutoMovieMotionHumanBody,
    model: IAutoMovieResolveCenterOfMass.IModel,
  ): (...query: Query) => IAutoMovieMotionHumanPosture {
    const place: ReturnType<typeof preparePlacement> = preparePlacement(
      body,
      model,
      false,
    );
    return (...query: Query): IAutoMovieMotionHumanPosture =>
      place(...query).posture;
  }

  /*
   * The bones a mass model reads, each once after the bones already asked for,
   * in the model's order.
   * Parameter asked: The bones already asked for, kept as they are.
   * Parameter model: The mass model.
   * Returns: The asked bones, then each segment's bone not asked before.
   */
  export function requested(
    asked: readonly AutoMovieHumanoidBone[],
    model: IAutoMovieResolveCenterOfMass.IModel,
  ): AutoMovieHumanoidBone[] {
    const bones: AutoMovieHumanoidBone[] = [...asked];
    const seen: boolean[] = [];
    for (const bone of asked) seen[AutoMovieEngineBoneIndex[bone]] = true;
    for (const segment of model.segments)
      if (seen[AutoMovieEngineBoneIndex[segment.bone]] !== true) {
        seen[AutoMovieEngineBoneIndex[segment.bone]] = true;
        bones.push(segment.bone);
      }
    return bones;
  }
}

/*
 * Read the same projected shape with or without its collision-only bones.
 */
function preparePlacement(
  body: IAutoMovieMotionHumanBody,
  model: IAutoMovieResolveCenterOfMass.IModel,
  floor: boolean,
): (...query: Query) => IPlacement {
  const readBones: IHumanPoseBones = preparePoseBones(
    body,
    prepareGymnasticsFrame.requested(
      floor ? humanColliderBones(body) : [],
      model,
    ),
  );
  return (
    raw: IAutoMovieMotionHumanPosture,
    centre: IAutoMovieVector3,
  ): IPlacement => {
    if (
      Object.values(raw.limbs).some(
        (goal: IAutoMovieHumanLimbGoal | undefined): boolean =>
          goal !== undefined,
      ) ||
      Object.values(raw.digits ?? {}).some(
        (goal: IAutoMovieHumanDigitGoal | undefined): boolean =>
          goal !== undefined,
      ) ||
      raw.rotation !== undefined
    )
      throw new Error(
        "Gymnastic frame preparation requires joint-only articulation",
      );

    const source: IAutoMovieMotionHumanPosture = {
      ...raw,
      root: { ...raw.root, y: 0 },
    };
    const bones: IAutoMovieResolvedBones = readBones(
      resolveHumanPosture(body, source).pose,
    );
    const com: IAutoMovieVector3 =
      AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassPlace(model, bones);
    return {
      posture: {
        ...raw,
        root: {
          x: source.root.x + (centre.x - com.x),
          y: centre.y - com.y,
          z: source.root.z + (centre.z - com.z),
        },
      },
      bones,
    };
  };
}

/*
 * The time-varying query for this plan's canonical gauge.
 */
type Query = [
  raw: IAutoMovieMotionHumanPosture,
  centre: IAutoMovieVector3,
  projection?: IAutoMovieMotionHumanPosture.Projection | undefined,
];

/*
 * The demand in world metres and the optional floor geometry it was read on.
 */
interface IPlacement {
  /*
   * The raw articulation translated to the requested COM.
   */
  posture: IAutoMovieMotionHumanPosture;

  /*
   * The bones in the reference posture with root `y` at zero.
   */
  bones: IAutoMovieResolvedBones;
}
