import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPartPressSites,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
} from "@automovie/interface";

import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { HUMAN_DIGIT_NAMES } from "../hand-kinematics/HUMAN_DIGIT_NAMES";
import { readHumanDigitBones } from "../hand-kinematics/readHumanDigitBones";
import { prepareReferenceFrameAt } from "../reference-frames/prepareReferenceFrameAt";
import { DIGIT_SURFACES } from "./DIGIT_SURFACES";
import { digitBoneOf } from "./digitBoneOf";
import type { IPressSitesAssignment } from "./IPressSitesAssignment";
import { pressSitesEntryPoint } from "./pressSitesEntryPoint";

type Target = IAutoMovieMotionHumanPartPressSites.ITarget;

/** A choice group's candidate places and resolved contact assignments. */
interface ICandidate {
  targets: Target[];
  frames: IPressSitesAssignment["frame"][];
  choices: {
    side: AutoMovieHumanSide;
    digit: IPressSitesAssignment["digit"];
    score: number;
  }[];
  score: number;
}

/** Resolve each press contact's target, hand, digit and frame. */
export function preparePressSitesAssignments(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanPartPressSites.IProps<string>,
  timeAt: (index: number) => number,
  axis: string,
): IAutoMovieResult<readonly IPressSitesAssignment[], IAutoMovieMotionError, null> {
  const contacts: readonly IAutoMovieMotionHumanPartPressSites.IContact<string>[] = props.contacts;
  const bones = preparePoseBones(context.body)(context.entry.pose);
  const groups = new Map<string, number[]>();
  for (const [index, contact] of contacts.entries()) {
    const key: string = contact.choice === undefined
      ? `#${index}`
      : `choice:${contact.choice}`;
    const own = groups.get(key);
    if (own === undefined) groups.set(key, [index]);
    else own.push(index);
  }
  const assigned: (IPressSitesAssignment | undefined)[] = new Array(contacts.length);
  for (const indices of groups.values()) {
    const lists: readonly Target[][] = indices.map((index) => {
      const target = contacts[index]!.target;
      return (Array.isArray(target) ? [...target] : [target]) as Target[];
    });
    const count: number = Math.min(...lists.map((list) => list.length));
    if (count === 0)
      return refuseHumanMotion({
        kind: "parameter",
        axis: `${axis}.contacts[${indices[0]!}].target`,
        value: [],
        reason: "a press contact needs at least one target",
        fix: "name the pressed site or a nonempty list of alternatives",
      }, context.offset + timeAt(indices[0]!));
    const candidates: ICandidate[] = [];
    const failures: IAutoMovieMotionError[][] = [];
    for (let slot = 0; slot < count; ++slot) {
      const frames: IPressSitesAssignment["frame"][] = [];
      const choices: ICandidate["choices"] = [];
      let score: number = 0;
      let failed: IAutoMovieMotionError[] | undefined;
      for (const [position, index] of indices.entries()) {
        const contact = contacts[index]!;
        const target = lists[position]![slot]!;
        const read = prepareReferenceFrameAt(context, { target })(timeAt(index));
        if (!read.success) {
          failed = [...read.errors];
          break;
        }
        frames.push(read.value);
        const chosen = chooseHand(
          context,
          bones,
          contact,
          props,
          read.value.position,
          index,
          axis,
        );
        if (!chosen.success) {
          failed = [...chosen.errors];
          break;
        }
        choices.push(chosen.value);
        score += chosen.value.score;
      }
      if (failed !== undefined) {
        failures.push(failed);
        continue;
      }
      candidates.push({
        targets: lists.map((list) => list[slot]!),
        frames,
        choices,
        score,
      });
    }
    if (candidates.length === 0)
      return {
        success: false,
        value: null,
        errors: failures[0] ?? [],
      };
    let best = candidates[0]!;
    for (const candidate of candidates.slice(1))
      if (candidate.score < best.score) best = candidate;
    for (const [position, index] of indices.entries()) {
      const contact = contacts[index]!;
      const chosen = best.choices[position]!;
      assigned[index] = {
        index,
        contact,
        target: best.targets[position]!,
        frame: best.frames[position]!,
        side: chosen.side,
        digit: chosen.digit,
        travel: contact.travel ?? 0,
      };
    }
  }
  return {
    success: true,
    value: assigned as IPressSitesAssignment[],
  };

  function chooseHand(
    local: IAutoMovieMotionHumanActionContext,
    resolved: IAutoMovieResolvedBones,
    contact: IAutoMovieMotionHumanPartPressSites.IContact<string>,
    all: IAutoMovieMotionHumanPartPressSites.IProps<string>,
    point: IPressSitesAssignment["frame"]["position"],
    index: number,
    path: string,
  ): IAutoMovieResult<ICandidate["choices"][number], IAutoMovieMotionError, null> {
    const sides: readonly AutoMovieHumanSide[] = contact.side !== undefined
      ? [contact.side]
      : all.side !== undefined
        ? [all.side]
        : ["left", "right"];
    const surfaces = contact.digit !== undefined
      ? [contact.digit]
      : DIGIT_SURFACES;
    let best: ICandidate["choices"][number] | undefined;
    for (const side of sides) {
      const available = availableDigits(local, side);
      for (const digit of surfaces) {
        if (!available.has(digitBoneOf(side, digit))) continue;
        const entry = pressSitesEntryPoint(local.body, resolved, side, digit);
        const score = AutoMovieCoreVector3.distance(entry, point);
        if (best === undefined || score < best.score)
          best = { side, digit, score };
      }
    }
    if (best === undefined) {
      const name = contact.digit !== undefined
        ? `contacts[${index}].digit`
        : `contacts[${index}].side`;
      return refuseHumanMotion({
        kind: "parameter",
        axis: `${path}.${name}`,
        value: contact.digit ?? contact.side ?? null,
        feasible: contact.digit !== undefined
          ? { kind: "alternatives", values: [...DIGIT_SURFACES] }
          : { kind: "alternatives", values: ["left", "right"] },
        reason: contact.digit !== undefined
          ? "the hand has no such complete digit to press with"
          : "neither hand has a complete digit to press with",
        fix: "name a digit and hand the body has",
      }, local.offset + timeAt(index));
    }
    return { success: true, value: best };
  }

  function availableDigits(
    local: IAutoMovieMotionHumanActionContext,
    side: AutoMovieHumanSide,
  ): Set<string> {
    const out = new Set<string>();
    for (const name of HUMAN_DIGIT_NAMES) {
      const digit: string = `${side}${name}`;
      const bonesNeeded = readHumanDigitBones(side, name);
      const region = local.body.surfaces.regions[
        `${name.toLowerCase()}Tip${side === "left" ? "Left" : "Right"}` as keyof typeof local.body.surfaces.regions
      ];
      if (bonesNeeded.every((bone) => local.body.topology.reachableBones.includes(bone)) &&
          (region === undefined || local.body.topology.reachableBones.includes(region.bone)))
        out.add(digit);
    }
    return out;
  }
}
