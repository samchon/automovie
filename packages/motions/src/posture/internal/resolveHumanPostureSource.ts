import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMoviePose,
  IAutoMoviePoseResolution,
} from "@automovie/interface";

import { HumanDigitFit } from "./HumanDigitFit";
import type { HumanLimbPair } from "./HumanLimbPair";
import { HumanPostureMemo } from "./HumanPostureMemo";
import { assembleHumanPosture } from "./assembleHumanPosture";
import { prepareHumanPoseResolution } from "./prepareHumanPoseResolution";
import { refitHumanPosture } from "./refitHumanPosture";
import { selectHumanPostureGoals } from "./selectHumanPostureGoals";
import { turnHumanPosture } from "./turnHumanPosture";

/*
 * Assemble, fit and finish a canonical source with independent public output.
 * The companion owned entry serves only constructors whose actual fresh
 * assembly and nonescaping source establish copy-on-write ownership.
 */
export function resolveHumanPostureSource(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  base: IAutoMoviePose | undefined,
  near: IAutoMovieMotionHumanResolveHumanPosture.INear,
  resolution: IAutoMoviePoseResolution.ISource | undefined,
  requested: ReadonlySet<AutoMovieHumanoidBone> | undefined,
  projection: IAutoMovieMotionHumanPosture.Projection | undefined,
): IAutoMovieMotionHumanResolveHumanPosture.ISeeded {
  return structuredClone(
    solve(
      body,
      posture,
      base,
      near,
      resolution,
      requested,
      projection,
      refitHumanPosture,
    ),
  );
}

/*
 * Posture assembly and fitting for callers that own the assembled source.
 */
export namespace resolveHumanPostureSource {
  /*
   * Assemble a posture's direct part (`assembleHumanPosture`).
   * Parameter body: The performer's body.
   * Parameter posture: The posture.
   * Parameter base: A pose whose joints replace clinical zero for unset bones.
   * Parameter projection: A projector the caller passes along; the body's own
   * projects.
   * Returns: The assembly.
   *
   * Root, heading, direct joints and their ROM projection do not depend on the
   * limb goals, so one assembly serves every fit of the same direct posture.
   * One O(B) assembly and projection; the caller owns the result and nothing
   * is retained.
   */
  export function assemble(
    body: IAutoMovieMotionHumanBody,
    posture: IAutoMovieMotionHumanPosture,
    base?: IAutoMoviePose,
    projection?: IAutoMovieMotionHumanPosture.Projection,
  ): IAutoMovieMotionHumanPosture.IAssembled {
    const assembled: ReturnType<typeof assembleHumanPosture> =
      assembleHumanPosture(body, posture, base, projection);
    return {
      posture,
      pose: assembled.pose,
      limbs: assembled.limbs,
      ...(base === undefined ? {} : { base }),
    };
  }

  /*
   * Fit limb goals and the assembly's digits on an assembly, as the owned
   * resolve does after assembling.
   * Parameter body: The performer's body.
   * Parameter assembled: The assembly; left unchanged.
   * Parameter limbs: Goals replacing the assembled posture's own, authored in the
   * same world as they are (turned here by the posture's whole-body
   * rotation); absent, the posture's own.
   * Parameter near: Each limb's nearby fit to continue.
   * Parameter resolution: Optional FK reader or lazy supplier of the same
   * synchronous evaluation.
   * Returns: The pose with the goals and digits fitted, and each fitted limb's
   * seed and value.
   *
   * The same ordered refit and digit fit as `owned`, so fitting the posture's
   * own goals on its assembly is the owned resolve of that posture. Each call
   * pays its fits only; the assembly's records are shared, never written.
   */
  export function fit(
    body: IAutoMovieMotionHumanBody,
    assembled: IAutoMovieMotionHumanPosture.IAssembled,
    limbs?: IAutoMovieMotionHumanPosture.LimbGoals,
    near: IAutoMovieMotionHumanResolveHumanPosture.INear = {},
    resolution?: IAutoMoviePoseResolution.ISource,
    requested?: ReadonlySet<AutoMovieHumanoidBone>,
    assess?: HumanLimbPair.Assessment,
  ): IAutoMovieMotionHumanResolveHumanPosture.ISeeded {
    return fitted(
      body,
      limbs === undefined
        ? assembled
        : {
            ...assembled,
            limbs: turnHumanPosture({ ...assembled.posture, limbs }).limbs,
          },
      near,
      resolution,
      requested,
      assess === undefined
        ? refitHumanPosture.constructed
        : (
            ...args: Parameters<typeof refitHumanPosture>
          ): ReturnType<typeof refitHumanPosture> =>
            refitHumanPosture.constructed(...args, assess),
    );
  }

  /*
   * Transfer fresh assembled and fitted records within their owning operation.
   * The caller supplies no borrowed base, and its reader is absent or lent:
   * assembly creates every result record from the raw demands, which it only
   * reads, and a native reader lends exact FK alone, so no result record
   * aliases the caller's.
   *
   * Defines actual private-source and reader premises and the fresh-result
   * transfer. The assembler creates every direct joint/root, the refit writes
   * only the records it solves, and digits operate on that owned pose. Selects
   * `refitHumanPosture.constructed` in the same solve composition; the public
   * entry selects the plain refit and clones at its boundary. No supplied base,
   * public ownership switch, fixture-specific path or changed numerical rule is
   * accepted. Omits the public entry's whole-result clone while retaining one
   * assembly and all required fitting/admission. Reuses original projection,
   * selected goals and digit owners.
   *
   * Each distinct input is solved once per body (`HumanPostureMemo`): a repeat
   * of an earlier resolve (the same posture, seeds, requested bones and
   * projector) is answered from that solve's stored copy, the same records to
   * the bit. The reader is not part of the key: it lends exact FK only, so it
   * cannot change the result. Every result handed out is a fresh copy its
   * caller owns.
   */
  export function owned(
    body: IAutoMovieMotionHumanBody,
    posture: IAutoMovieMotionHumanPosture,
    near: IAutoMovieMotionHumanResolveHumanPosture.INear,
    resolution: IAutoMoviePoseResolution.ISource | undefined,
    requested: ReadonlySet<AutoMovieHumanoidBone> | undefined,
    projection: IAutoMovieMotionHumanPosture.Projection | undefined,
  ): IAutoMovieMotionHumanResolveHumanPosture.ISeeded {
    return HumanPostureMemo.resolve(
      body,
      posture,
      near,
      requested,
      projection,
      (): IAutoMovieMotionHumanResolveHumanPosture.ISeeded =>
        solve(
          body,
          posture,
          undefined,
          near,
          resolution,
          requested,
          projection,
          refitHumanPosture.constructed,
        ),
    );
  }

  /*
   * Resolve the owned free-curve snapshot with current hinged correction.
   *
   * States private snapshot/native-reader premises and the curve's explicit
   * constrained continuation policy. Uses identical canonical assembly and
   * current goals; only the actual owned curve selects
   * refitHumanPosture.continued and subsequently admits its actual physical
   * result. Shares solve with ordinary owned and independent source
   * entrypoints; no separate numerical solver or raw ownership flag is added.
   * Does not change public cold/near selection, source admission, contact
   * policy, target, ROM or tolerance. Selects prepared current hinged
   * correction before generic cold setup where supported; all actual
   * physical/continuity checks remain and gains are unmeasured. Actual private
   * source construction establishes ownership while exact current values and
   * explicit algorithm policy govern memo equivalence. Transfers owned current
   * records to the preparation; the source, reader and callback never enter
   * result history.
   */
  export function continued(
    body: IAutoMovieMotionHumanBody,
    posture: IAutoMovieMotionHumanPosture,
    near: IAutoMovieMotionHumanResolveHumanPosture.INear,
    resolution: IAutoMoviePoseResolution.ISource | undefined,
    projection: IAutoMovieMotionHumanPosture.Projection | undefined,
  ): IAutoMovieMotionHumanResolveHumanPosture.ISeeded {
    return solve(
      body,
      posture,
      undefined,
      near,
      resolution,
      undefined,
      projection,
      refitHumanPosture.continued,
    );
  }
}

/*
 * Keep canonical composition and current requested-goal admission in one owner.
 */
function solve(
  body: IAutoMovieMotionHumanBody,
  raw: IAutoMovieMotionHumanPosture,
  base: IAutoMoviePose | undefined,
  near: IAutoMovieMotionHumanResolveHumanPosture.INear,
  resolution: IAutoMoviePoseResolution.ISource | undefined,
  requested: ReadonlySet<AutoMovieHumanoidBone> | undefined,
  projection: IAutoMovieMotionHumanPosture.Projection | undefined,
  refit: (
    ...args: Parameters<typeof refitHumanPosture>
  ) => ReturnType<typeof refitHumanPosture>,
): IAutoMovieMotionHumanResolveHumanPosture.ISeeded {
  return fitted(
    body,
    resolveHumanPostureSource.assemble(body, raw, base, projection),
    near,
    resolution,
    requested,
    refit,
  );
}

/*
 * The second half of the composition: the assembly's goals fitted in order,
 * then its digits.
 */
function fitted(
  body: IAutoMovieMotionHumanBody,
  assembled: IAutoMovieMotionHumanPosture.IAssembled,
  near: IAutoMovieMotionHumanResolveHumanPosture.INear,
  resolution: IAutoMoviePoseResolution.ISource | undefined,
  requested: ReadonlySet<AutoMovieHumanoidBone> | undefined,
  refit: (
    ...args: Parameters<typeof refitHumanPosture>
  ) => ReturnType<typeof refitHumanPosture>,
): IAutoMovieMotionHumanResolveHumanPosture.ISeeded {
  const posture: IAutoMovieMotionHumanPosture = {
    ...assembled.posture,
    limbs: assembled.limbs,
  };
  const read: ReturnType<typeof prepareHumanPoseResolution> =
    prepareHumanPoseResolution(resolution);
  const limbs: IAutoMovieMotionHumanPosture["limbs"] =
    requested === undefined || Object.keys(near).length !== 0
      ? posture.limbs
      : selectHumanPostureGoals(body, posture, requested);
  const solved: IAutoMovieMotionHumanResolveHumanPosture.ISeeded = refit(
    body,
    assembled.pose,
    limbs,
    near,
    read,
  );
  return {
    ...solved,
    pose: HumanDigitFit.fitted(
      body,
      solved.pose,
      posture.digits,
      read,
      requested,
    ),
  };
}
