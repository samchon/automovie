import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanJacobian,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResult,
} from "@automovie/interface";

import { HUMAN_BODY_FIT_PRICE } from "../body-fit/HUMAN_BODY_FIT_PRICE";
import { HUMAN_BODY_FIT_TOLERANCE } from "../body-fit/HUMAN_BODY_FIT_TOLERANCE";
import type { IHumanBodyFitMeritEvaluation } from "../body-fit/IHumanBodyFitMeritEvaluation";
import { HumanFitPairs } from "../body-fit/pairs/HumanFitPairs";
import { prepareBodyFloorShapes } from "../body-fit/prepareBodyFloorShapes";
import { prepareHumanBodyFitFit } from "../body-fit/prepareHumanBodyFitFit";
import { prepareRaisedKneeSupport } from "../body-fit/prepareRaisedKneeSupport";
import { HUMAN_FIT_VARIABLES_BODY } from "../body-fit/variables/HUMAN_FIT_VARIABLES_BODY";
import { prepareHumanFitVariablesVector } from "../body-fit/variables/prepareHumanFitVariablesVector";
import { prepareSupportKeyHeels } from "../body-kinematics/prepareSupportKeyHeels";
import { prepareSupportSeed } from "../body-kinematics/prepareSupportSeed";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { type ISupportKeyHeelsPlaced } from "../locomotion/ISupportKeyHeelsPlaced";
import { SUPPORT_KEY_BRACED } from "../locomotion/SUPPORT_KEY_BRACED";
import { admittedSupportPosture } from "../locomotion/admittedSupportPosture";
import { DOWN } from "../reference-frames/DOWN";
import { ZERO } from "../reference-frames/ZERO";
import type { ContactPoint } from "./ContactPoint";
import { type ISupportContactForm } from "./ISupportContactForm";
import { type ISupportContactPlaced } from "./ISupportContactPlaced";
import { type SupportContactForm } from "./SupportContactForm";
import { type SupportContactPlace } from "./SupportContactPlace";
import type { SupportKeySolve } from "./SupportKeySolve";
import { prepareBilateralSupport } from "./prepareBilateralSupport";
import { prepareDirectFloorSupport } from "./prepareDirectFloorSupport";
import { prepareFastSupportMerit } from "./prepareFastSupportMerit";
import { preparePairedFloorSupport } from "./preparePairedFloorSupport";
import { prepareSupportContactForm } from "./prepareSupportContactForm";
import { prepareSupportThighClearance } from "./prepareSupportThighClearance";
import { supportContactOnFloor } from "./supportContactOnFloor";

/**
 * The key posture on a set of contacts, refused where a contact misses.
 * Parameter body: The body.
 * Parameter miss: How far a contact may miss its target, millimetres.
 * Parameter form: The contact frames for the plan's unchanged body, including its
 * measured quiet-foot normals.
 * Parameter braced: Whether both hands brace on a rigid aid frame through the
 * plan, so the fit keeps the preferred posture's roll (`BRACED`).
 * Parameter fixedStation: A contact whose authored point must remain fixed.
 * Parameter bodyShapes: The floor geometry shared by the keys and intervals.
 * Parameter retainBall: Preserve the forefoot support of a person being helped up.
 * Returns: The solver of one key.
 */
export function prepareSupportKeySolved(
  body: IAutoMovieMotionHumanBody,
  miss: number,
  form: SupportContactForm = prepareSupportContactForm(body),
  braced: boolean = false,
  fixedStation?: (contact: ISupportContactPlaced) => boolean,
  occurrence?: Pick<IAutoMovieMotionHumanActionContext, "subject" | "offset">,
  bodyShapes: ReturnType<typeof prepareBodyFloorShapes> = prepareBodyFloorShapes(
    body,
  ),
  retainBall: boolean = false,
): SupportKeySolve {
  const heels: ReturnType<typeof prepareSupportKeyHeels> =
    prepareSupportKeyHeels(body, miss, retainBall);
  const variables: readonly IAutoMovieMotionHumanJacobian.IVariable[] = braced
    ? SUPPORT_KEY_BRACED
    : HUMAN_FIT_VARIABLES_BODY;
  const pairs: ReturnType<typeof HumanFitPairs> = HumanFitPairs(body);
  const vector: ReturnType<typeof prepareHumanFitVariablesVector> =
    prepareHumanFitVariablesVector(variables);
  const directFloor: ReturnType<typeof prepareDirectFloorSupport> =
    prepareDirectFloorSupport(body, variables, vector, pairs, bodyShapes);
  // Whether the body bears colliders on a form's bones, read once per pattern
  // and held by this solver for as long as it lives.
  const displayed: Map<RegExp, boolean> = new Map();
  function bears(pattern: RegExp): boolean {
    // Stateful expressions supplied by a custom form consume lastIndex.
    const stable: boolean = !pattern.global && !pattern.sticky;
    const known: boolean | undefined = stable
      ? displayed.get(pattern)
      : undefined;
    if (known !== undefined) return known;
    const found: boolean = body.colliders.segments.some(
      ({ bone, shapes }: typeof body.colliders.segments[number]): boolean =>
        pattern.test(bone) && shapes.length > 0,
    );
    if (stable) displayed.set(pattern, found);
    return found;
  }
  let pairedFloorReader: ReturnType<typeof preparePairedFloorSupport> | undefined;
  let raisedKneeReader: ReturnType<typeof prepareRaisedKneeSupport> | undefined;
  let seedOfReader: ReturnType<typeof prepareSupportSeed> | undefined;
  let bilateralReader: ReturnType<typeof prepareBilateralSupport> | undefined;
  let fitReader: ReturnType<typeof prepareHumanBodyFitFit> | undefined;
  let clearThighs: ReturnType<typeof prepareSupportThighClearance> | undefined;
  function getFit(): ReturnType<typeof prepareHumanBodyFitFit> {
    return (fitReader ??= prepareHumanBodyFitFit({
      body,
      // An unbraced fit keeps the default variable set, unchanged.
      ...(braced ? { variables } : {}),
    }, undefined, "support"));
  }
  return (
    preferred: IAutoMovieMotionHumanPosture,
    from: IAutoMovieMotionHumanPosture,
    contacts: readonly ISupportContactPlaced[],
    at: SupportContactPlace,
    label: string,
    swings: readonly IAutoMovieMotionHumanBodyFitTypes.ITarget[] = [],
    held: boolean = false,
    stancePrefer: boolean = false,
    earlier: readonly IAutoMovieMotionHumanPosture[] = [],
    second?: number,
    repeated?: IAutoMovieMotionHumanPosture,
  ): ReturnType<SupportKeySolve> => {
    const points: ContactPoint[] = contacts.map(at);
    const forms: ISupportContactForm[] = contacts.map(
      (c: ISupportContactPlaced, k: number): ISupportContactForm =>
        form(c)(points[k]!),
    );
    const bearing: RegExp[] = forms.flatMap(
      (f: ISupportContactForm): RegExp[] =>
        f.bearing === undefined ? [] : [f.bearing],
    );
    let floorIndex: number = 0;
    const floors: (number | undefined)[] = [];
    const film: number | undefined =
      second === undefined || occurrence === undefined
        ? undefined
        : occurrence.offset + second;
    for (const [k, form] of forms.entries()) {
      const bearing: RegExp | undefined = form.bearing;
      if (bearing !== undefined && !bears(bearing))
        return missing(contacts[k]!, points[k]!);
      floors.push(bearing === undefined ? undefined : floorIndex++);
    }
    function missing(
      contact: ISupportContactPlaced,
      point: ContactPoint,
    ): IAutoMovieResult.IFailure<null, IAutoMovieMotionError> {
      return refuseHumanMotion({
        kind: "base",
        axis: "stances",
        performer: occurrence?.subject ?? "",
        value: { contact: contact.part, key: label },
        reason: `the body has no displayed bearing geometry for ${contact.part} at ${label}`,
        fix: "give the body a collider for that bearing region or author another support",
      }, film, point ?? undefined);
    }
    const floorFootBones: Set<string> = new Set();
    for (let k: number = 0; k < contacts.length; ++k) {
      if (floors[k] === undefined) continue;
      if (contacts[k]!.part === "leftFoot") {
        floorFootBones.add("leftFoot");
        floorFootBones.add("leftToes");
      } else if (contacts[k]!.part === "rightFoot") {
        floorFootBones.add("rightFoot");
        floorFootBones.add("rightToes");
      }
    }
    const placedHeels: readonly ISupportKeyHeelsPlaced[] = contacts.map(
      (contact: ISupportContactPlaced, k: number): ISupportKeyHeelsPlaced => ({
        contact,
        point: points[k]!,
      }),
    );
    const resolvedHeels: readonly IAutoMovieMotionHumanBodyFitTypes.ITarget[] = heels(
      from,
      preferred,
      placedHeels,
      stancePrefer,
    );
    // A toe can stay level as the heel rises. When both feet remain on
    // the floor and the stance explicitly returns to neutral toes, level
    // the soles too. Otherwise the next plant inherits a raised sole
    // point even though the toes were bearing on the floor.
    const levelSoles: boolean =
      stancePrefer && contacts.length === 2 && floorFootBones.size === 4 &&
      swings.length === 0 && preferred.pitch === 0 && preferred.roll === 0 &&
      preferred.joints.leftToes?.[0] === 0 && preferred.joints.rightToes?.[0] === 0 &&
      contacts.every((c) => c.target === undefined && c.step !== true);
    const holding: IAutoMovieMotionHumanBodyFitTypes.ITarget[] = [
      ...forms.map(
        (f: ISupportContactForm): IAutoMovieMotionHumanBodyFitTypes.ITarget =>
          f.target,
      ),
      ...(levelSoles
        ? [body.surfaces.sockets.soleLeft, body.surfaces.sockets.soleRight].map(
            (sole): IAutoMovieMotionHumanBodyFitTypes.ITarget => ({
              bone: sole.bone,
              point: sole.point,
              axes: [],
              goal: ZERO,
              normal: { local: sole.normal, world: DOWN },
            }),
          )
        : []),
      // Omit redundant skin-socket y-only rows on feet that already carry a
      // rigid floor collider bearing, avoiding skin-vs-collider datum conflict.
      ...resolvedHeels.filter(
        (target: IAutoMovieMotionHumanBodyFitTypes.ITarget): boolean =>
          !(
            floorFootBones.has(target.bone) &&
            target.axes !== undefined &&
            target.axes.length === 1 &&
            target.axes[0] === "y"
          ),
      ),
    ];
    const targets: IAutoMovieMotionHumanBodyFitTypes.ITarget[] = [
      ...holding,
      ...swings,
    ];
    // Select the less violated of the previous solution and the geometrically
    // placed preference before the one SQP solve. This is a seed selection,
    // not a retry: both candidates are measured on the same full merit rows.
    const key: Float64Array = vector(preferred);
    const allFloor: boolean = points.every(
      (point: ContactPoint): boolean => point === null || supportContactOnFloor(point),
    );
    const merit: ReturnType<typeof prepareFastSupportMerit> = prepareFastSupportMerit(
      body,
      bodyShapes,
      variables,
      preferred,
      targets,
      bearing,
      pairs,
      key,
      HUMAN_BODY_FIT_PRICE,
      allFloor
        ? AutoMovieCoreFilmTolerance.REFINEMENT
        : HUMAN_BODY_FIT_TOLERANCE,
      allFloor
        ? (AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE * Math.PI) / 180
        : HUMAN_BODY_FIT_TOLERANCE,
    );
    let repeatedSeed:
      | {
          posture: IAutoMovieMotionHumanPosture;
          evaluation: IHumanBodyFitMeritEvaluation;
        }
      | undefined;
    let originalRepeated: IHumanBodyFitMeritEvaluation | undefined;
    if (repeated !== undefined && repeated !== preferred) {
      const previousShape: IHumanBodyFitMeritEvaluation = merit.evaluate(
        vector(repeated),
      );
      originalRepeated = previousShape;
      if (merit.holds(previousShape.misses))
        return {
          success: true,
          value: admittedSupportPosture(repeated, previousShape.r.written),
        };
      repeatedSeed = { posture: repeated, evaluation: previousShape };
      if (allFloor && swings.length === 0) {
        let sumX: number = 0;
        let sumZ: number = 0;
        let anchoredCount: number = 0;
        for (let k: number = 0; k < contacts.length; ++k) {
          const point: ContactPoint = points[k]!;
          if (point === null) continue;
          const target: IAutoMovieMotionHumanBodyFitTypes.ITarget =
            forms[k]!.target;
          const bone =
            previousShape.r.bones[AutoMovieCoreBoneIndex[target.bone]]!;
          const actual =
            target.point === undefined
              ? bone.worldPosition
              : AutoMovieCoreVector3.add(
                  bone.worldPosition,
                  AutoMovieCoreQuaternion.rotateVector(
                    bone.worldRotation,
                    target.point,
                  ),
                );
          sumX += point.x - actual.x;
          sumZ += point.z - actual.z;
          ++anchoredCount;
        }
        if (anchoredCount > 0) {
          const dx: number = sumX / anchoredCount;
          const dz: number = sumZ / anchoredCount;
          const shifted: IAutoMovieMotionHumanPosture = {
            ...repeated,
            root: {
              x: repeated.root.x + dx,
              y: repeated.root.y,
              z: repeated.root.z + dz,
            },
          };
          const shiftedEval: IHumanBodyFitMeritEvaluation = merit.evaluate(
            vector(shifted),
          );
          if (merit.holds(shiftedEval.misses))
            return {
              success: true,
              value: admittedSupportPosture(shifted, shiftedEval.r.written),
            };
          if (shiftedEval.violation < previousShape.violation)
            repeatedSeed = { posture: shifted, evaluation: shiftedEval };
        }
      }
    }
    const stated: IHumanBodyFitMeritEvaluation = merit.evaluate(key);
    if (merit.holds(stated.misses))
      return {
        success: true,
        value: admittedSupportPosture(preferred, stated.r.written),
      };
    let directSeed: IAutoMovieMotionHumanPosture | undefined;
    let directViolation: number = Infinity;
    const direct: ReturnType<typeof directFloor> = directFloor(
      preferred,
      from,
      contacts,
      forms,
      points,
      floors,
      targets,
      swings,
      merit,
      stated,
      bearing,
      key,
      repeatedSeed,
    );
    if (direct !== undefined) {
      if (direct.admitted)
        return { success: true, value: admittedSupportPosture(direct.posture, direct.evaluation.r.written) };
      directSeed = direct.posture;
      directViolation = direct.evaluation.violation;
    }
    if (swings.length === 0) {
      const paired: ReturnType<ReturnType<typeof preparePairedFloorSupport>> =
        (pairedFloorReader ??= preparePairedFloorSupport(body))(
          directSeed ?? preferred,
          from,
          contacts,
          targets,
          bearing,
          merit,
        );
      if (paired !== undefined) return { success: true, value: paired };
    }
    const previous: IHumanBodyFitMeritEvaluation =
      preferred === from
        ? stated
        : from === repeated && originalRepeated !== undefined
          ? originalRepeated
          : merit.evaluate(vector(from));
    if (held && merit.holds(previous.misses))
      return { success: true, value: admittedSupportPosture(from, previous.r.written) };
    let start: IAutoMovieMotionHumanPosture =
      stated.violation < previous.violation ? preferred : from;
    let least: number = Math.min(stated.violation, previous.violation);
    let alignedSeed: IAutoMovieMotionHumanPosture | undefined;
    let alignedViolation: number = Infinity;
    if (!merit.holds(previous.misses)) {
      if (swings.length === 0) {
        const closed: ReturnType<ReturnType<typeof prepareRaisedKneeSupport>> =
          (raisedKneeReader ??= prepareRaisedKneeSupport(body))(
            preferred,
            from,
            contacts,
            holding,
            bearing,
            merit,
          );
        if (closed !== undefined) return { success: true, value: closed };
      }
      const aligned: ReturnType<ReturnType<typeof prepareSupportSeed>> =
        (seedOfReader ??= prepareSupportSeed(body))(
          preferred,
          contacts,
          holding,
        );
      if (aligned !== undefined) {
        const corrected: IHumanBodyFitMeritEvaluation = merit.evaluate(
          vector(aligned),
        );
        if (merit.holds(corrected.misses))
          return { success: true, value: admittedSupportPosture(aligned, corrected.r.written) };
        alignedSeed = aligned;
        alignedViolation = corrected.violation;
      }
    }
    // An earlier key on the same parts already bore where this one is placed
    // when the stance returns to its places; it joins the same seed
    // selection, measured on the same merit rows.
    for (const seed of earlier) {
      if (seed === from || seed === preferred) continue;
      const score: number = seed === repeated && originalRepeated !== undefined
        ? originalRepeated.violation
        : merit.seedViolation(vector(seed), least);
      if (score < least) {
        start = seed;
        least = score;
      }
    }
    if (alignedSeed !== undefined && alignedViolation < least) {
      start = alignedSeed;
      least = alignedViolation;
    }
    if (directSeed !== undefined && directViolation < least) start = directSeed;
    function fitted(
      on: IAutoMovieMotionHumanBodyFitTypes.ITarget[],
      seed: IAutoMovieMotionHumanPosture = start,
    ): IAutoMovieMotionHumanBodyFitTypes.IResult {
      return getFit()(
        {
          posture: preferred,
          start: seed,
          targets: on,
          bearing,
        },
        undefined,
        on === targets ? { key, merit, stated } : undefined,
      );
    }
    function misses(r: IAutoMovieMotionHumanBodyFitTypes.IResult): boolean {
      return contacts.some((_contact, k: number): boolean => {
        const gap: number | null = measured(r, k);
        return gap === null || gap > miss;
      });
    }
    function measured(
      r: IAutoMovieMotionHumanBodyFitTypes.IResult,
      k: number,
    ): number | null {
      const floor: number | undefined = floors[k];
      const height: number | null = floor === undefined
        ? 0
        : (r.bearing?.[floor] ?? null);
      return height === null
        ? null
        : Math.max(
            Math.abs(height),
            points[k] === null ? 0 : r.residuals[k]!.point,
          );
    }
    // A stepping part's swing is an aim of the step, never one of what
    // bears: where its top cannot be reached with every contact kept (a
    // large body's leg brought forward from the hands and knees), the key
    // is the supports' posture without it, and a contact that misses there
    // is refused.
    let result: IAutoMovieMotionHumanBodyFitTypes.IResult = fitted(targets);
    if (!braced && result.feasible && allFloor && swings.length > 0 &&
        contacts.length === 1 && contacts[0]!.part.endsWith("Foot"))
      result = (clearThighs ??= prepareSupportThighClearance(body))(
        result, { posture: preferred, targets, bearing },
      );
    if (swings.length > 0 && misses(result)) result = fitted(holding);
    // The preceding support can leave a limb against its range boundary.
    // The authored stance supplies its own articulation on the other side
    // of that boundary, even when its initial aggregate error is larger.
    if (start !== preferred && misses(result)) {
      const statedFit: IAutoMovieMotionHumanBodyFitTypes.IResult = fitted(
        holding,
        preferred,
      );
      if (!misses(statedFit)) result = statedFit;
    }
    // A three-support predecessor may be closer in aggregate while its
    // fourth limb is on the wrong side of a joint limit. A fully bilateral
    // support has a second physical branch from the already placed side.
    if (misses(result)) {
      const symmetric: ReturnType<ReturnType<typeof prepareBilateralSupport>> =
        (bilateralReader ??= prepareBilateralSupport(body))(
          from,
          contacts,
          forms.map(
            (form: ISupportContactForm): typeof form.target => form.target,
          ),
        );
      if (symmetric !== undefined) {
        const paired: IAutoMovieMotionHumanBodyFitTypes.IResult = fitted(
          holding,
          symmetric,
        );
        if (!misses(paired)) result = paired;
      }
    }
    const stations: readonly boolean[] | undefined =
      fixedStation === undefined ? undefined : contacts.map(fixedStation);
    const stationMiss: number = (1000 * AutoMovieCoreFilmTolerance.SITE) / 2;
    const missedPoint: boolean = points.some(
      (point: ContactPoint, k: number): boolean =>
        point !== null && result.residuals[k]!.point > miss,
    );
    if (missedPoint || stations?.some(
      (fixed: boolean, k: number): boolean =>
        fixed && result.residuals[k]!.point > stationMiss,
    ) === true) {
      // A soft angular preference can pull a bearing limb off its support.
      // In that case require the placed points together so fixing one
      // cannot free another. Floor regions without a point stay unconstrained
      // in the floor plane. A tighter station alone needs only its own lock.
      const angles: IAutoMovieMotionHumanBodyFitTypes.ITarget[] = [];
      const locked: IAutoMovieMotionHumanBodyFitTypes.ITarget[] = holding.map(
        (
          target: IAutoMovieMotionHumanBodyFitTypes.ITarget,
          k: number,
        ): IAutoMovieMotionHumanBodyFitTypes.ITarget => {
          if (stations?.[k] !== true &&
            (!missedPoint || k >= points.length || points[k] === null)) return target;
          const { normal, rotation, ...point } = target;
          if (normal !== undefined || rotation !== undefined)
            angles.push({ ...target, axes: [] });
          return { ...point, required: true };
        },
      );
      result = fitted([...locked, ...angles], result.posture);
    }
    for (const [k, contact] of contacts.entries()) {
      const limit: number = stations?.[k] === true ? stationMiss : miss;
      const gap: number | null = measured(result, k);
      if (gap === null) return missing(contact, points[k]!);
      if (gap > limit)
        return refuseHumanMotion({
          kind: "reach",
          performer: occurrence?.subject ?? "",
          axis: "stances",
          value: gap,
          reason: `the ${contact.part} misses its target by ${gap.toFixed(1)} mm at ${label}, past the ${limit} mm a contact may miss by`,
          fix: "move the target nearer the stance's other contacts, or add a stance between",
        }, film, points[k] ?? undefined);
    }
    return { success: true, value: result.posture };
  };
}
