import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { prepareHumanBeneathObservation } from "../../reference-frames/prepareHumanBeneathObservation";
import { prepareHumanTrunkCrouchCandidate } from "../../trunk-crouch/prepareHumanTrunkCrouchCandidate";
import { humanTrunkPoseKneeInclineReach } from "../../trunk-pose/humanTrunkPoseKneeInclineReach";
import type { IShareBinding } from "./IShareBinding";
import type { IShareRecourse } from "./IShareRecourse";
import { bindHand } from "./bindHand";

/** Try the opposite sides of a round shaft on a single planted base. */
export function prepareSharedShaft({
  context, setup, props, bindings, hands, prepareKeys,
}: IShareRecourse): ReturnType<typeof hands> | undefined {
  if (setup.local.length !== 2 || setup.local.some((
    { startsHeld, freedom, site },
  ) =>
    startsHeld || freedom !== undefined || site.symmetry !== "round" ||
    (site.grip ?? "power") !== "power",
  )) return undefined;
  const { body } = context;
  // Turn the approach about the site's +X. The solid stays in place so
  // bindHand closes the fingers anew against the actual shaft and fittings.
  const opposite = setup.local.map((holder) => {
    const { site } = holder;
    const rotation = AutoMovieCoreQuaternion.multiply(site.frame.rotation, {
      x: 1,
      y: 0,
      z: 0,
      w: 0,
    });
    const turned = { ...site, frame: { ...site.frame, rotation } };
    const prop = setup.model.prop;
    return bindHand(
      context,
      {
        ...setup,
        model: {
          ...setup.model,
          prop: {
            ...prop,
            affordances: prop.affordances!.map((a) =>
              a.id === site.id ? turned : a,
            ),
          },
        },
      },
      { ...holder, site: turned },
      context.entry.holds[holder.side],
    );
  });
  const choices = [3, 1, 2, 0].flatMap((mask) => {
    const grips: IShareBinding[] = [...bindings];
    const changed: ReturnType<typeof bindHand>[] = [];
    for (const [i, bound] of opposite.entries()) {
      if ((mask & (1 << i)) === 0) continue;
      if (!bound.success) return [];
      grips[i] = bound.value;
      changed.push(bound);
    }
    return [{ grips, changed }];
  });
  const read = preparePoseBones(body, ["leftUpperArm", "rightUpperArm"]);
  const slots: Map<number, number> = new Map();
  const arms = setup.local.map(({ side, site, times }, index) => {
    const upper = AutoMovieCoreBoneIndex[`${side}UpperArm`];
    const elbow = body.rest[AutoMovieCoreBoneIndex[`${side}LowerArm`]]!;
    const wrist = body.rest[AutoMovieCoreBoneIndex[`${side}Hand`]]!;
    // Triangle inequality, including the largest permitted slide on a bar.
    const radius: number = AutoMovieCoreVector3.distance(body.rest[upper]!, elbow) +
      AutoMovieCoreVector3.distance(elbow, wrist) +
      Math.max(...choices.map(({ grips }) => AutoMovieCoreVector3.length(grips[index]!.contact))) +
      (site.length ?? 0) / 2 + AutoMovieCoreFilmTolerance.SITE;
    return times.map((time: number) => {
      if (!slots.has(time)) slots.set(time, slots.size);
      return {
        upper, radius, time, slot: slots.get(time)!,
        point: AutoMovieCoreRigidTransform.preparePoint(setup.at(time).frame)(site.frame.translation),
      };
    });
  }).flat();
  const maximum: number = (body.measure.thigh + body.measure.shank) / 2;
  const incline: number = humanTrunkPoseKneeInclineReach();
  // Coarse discovery on both axes. Fit every surviving key with the
  // original wrist, foot and contact tolerances.
  const step: number = 8 * AutoMovieCoreFilmTolerance.SITE;
  for (let level: number = 0; level <= Math.ceil(maximum / step); ++level) {
    const depth: number = Math.min(maximum, level * step);
    for (
      let pitch: number = 0;
      pitch <= incline;
      pitch += 2 * AutoMovieCoreFilmTolerance.SITE_ATTITUDE
    ) {
      const trial = prepareHumanTrunkCrouchCandidate(context, {
        phases: props.phases,
        start: "start",
        end: "end",
        rise: setup.local[0]!.start,
        fall: 0,
        depth,
        pitch,
      });
      if (!trial.success) continue;
      const keys = (
        part: IAutoMovieMotionHumanPreparedPart,
      ): ReturnType<typeof prepareKeys> =>
        prepareKeys(
          prepareHumanBeneathObservation(
            AutoMovieMotionHumanAuthoring.over(context, [part]),
            props.phases.end,
          ),
        );
      const base = keys(trial.value.trunk);
      if (!base.success) return base;
      // A posture key supplies both shoulders. Preserve the short circuit
      // and never carry the frames into another pitch or depth trial.
      const shoulders: IAutoMovieResolvedBones[] = [];
      if (arms.some(({ upper, radius, time, slot, point }) => {
        const bones: IAutoMovieResolvedBones = shoulders[slot] ??= read(base.value(time).pose);
        const shoulder: IAutoMovieVector3 = bones[upper]!.worldPosition;
        return AutoMovieCoreVector3.distance(shoulder, point) > radius;
      })) continue;
      const part = trial.value.complete();
      const fitted = keys(part);
      if (!fitted.success) return fitted;
      for (const { grips, changed } of choices) {
        const pair = hands(fitted.value, grips);
        if (pair.success)
          return withContactWarnings({
            ...pair, value: [part, ...pair.value],
          }, trial, fitted, ...changed);
        if (!pair.errors.every(({ kind }) => kind === "reach")) return pair;
      }
    }
  }
  return undefined;
}
