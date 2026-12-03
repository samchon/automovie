import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

import { prepareAssembleHumanPosture } from "./prepareAssembleHumanPosture";
import { prepareFitHumanPosture } from "./prepareFitHumanPosture";

/*
 * Resolve a posture into a canonical pose: the root from the posture's position
 * and heading, every directly set joint clamped to the rig's range of motion,
 * then each limb goal by the engine's two-bone fit with its bend hint, legs
 * before arms and each limb after a limb its goal rides (`orderHumanLimbs`),
 * last, so nothing moves a solved goal afterwards.
 *
 * Bones a posture neither sets nor solves stand at clinical zero, so every pose
 * this returns lists every rig bone and reads the same on any renderer. The
 * limb fit is `fitChainToTarget`, which clamps its candidates to the rig's
 * range of motion and searches bend planes when the hinted one misses; the set
 * joints are clamped by `clampPose` before it, so no returned angle exceeds the
 * rig's declared range and the clamp never moves a plant. Two arms with goals,
 * neither riding the other, are one coupled problem (`HumanLimbPair`): fitted
 * each on its own, and solved together only where the two fits meet, so a
 * mirrored posture resolves to the mirror of the original's bones. Digit goals
 * are fitted after every limb, each digit reaching from the hand its arm placed
 * (`HumanDigitFit`).
 *
 * A caller may restrict an explicit observation to requested bone frames.
 * Unsupported dependencies keep ordinary complete fitting. A posture placed
 * from a preparation carries its own solve (`HumanPosturePreparation.IPlaced`)
 * for its reader to take instead of resolving it here.
 * Parameter body: The performer's body.
 * Parameter requested: Observational bone demand: only these frames equal full
 * resolution; unneeded world limb goals may remain at clamped authored joints.
 * Foot contacts retain re-aim/toe correction; continued, unsupported or
 * arm-dependent context keeps full resolution.
 * Returns: The reader of the canonical pose and each fitted limb's seed and
 * value, from the posture and what the fit starts from.
 */
export function prepareResolveHumanPosture(
  body: IAutoMovieMotionHumanBody,
  requested?: readonly AutoMovieHumanoidBone[],
): (
  posture: IAutoMovieMotionHumanPosture,
  options?: IOptions,
) => IAutoMovieMotionHumanResolveHumanPosture.ISeeded {
  const assemble = prepareAssembleHumanPosture(body);
  const fitOwn = prepareFitHumanPosture(body, requested, { assembled: true });
  const fitBase = prepareFitHumanPosture(body, requested, { assembled: false });
  return (
    posture: IAutoMovieMotionHumanPosture,
    { base, near = {} }: IOptions = {},
  ): IAutoMovieMotionHumanResolveHumanPosture.ISeeded => {
    // A base's records are not the assembly's own, so only a base-free assembly
    // skips the fits' admission.
    const seeded: IAutoMovieMotionHumanResolveHumanPosture.ISeeded =
      (base === undefined ? fitOwn : fitBase)(assemble(posture, base), near);

    // The chest's compression moves no bone; the pose carries it to the
    // drawing.
    return posture.compression === undefined
      ? seeded
      : {
          ...seeded,
          pose: { ...seeded.pose, compression: posture.compression },
        };
  };
}

/*
 * What a fit starts from.
 */
interface IOptions {
  /*
   * A pose whose joints replace clinical zero for unset bones, such as a
   * transition's displayed pose; its root is ignored.
   */
  base?: IAutoMoviePose | undefined;

  /*
   * Each limb's nearby fit to continue; a limb not named is solved cold.
   */
  near?: IAutoMovieMotionHumanResolveHumanPosture.INear | undefined;
}
