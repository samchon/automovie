import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanLayerSource,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionHumanSkill,
  IAutoMovieMotionTarget,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { HumanSkill } from "../../skill/internal/HumanSkill";
import { HumanPerformanceAim } from "./HumanPerformanceAim";
import { HumanPerformanceRead } from "./HumanPerformanceRead";
import { prepareInitialHoldingArm } from "./prepareInitialHoldingArm";
import { prepareInitialPropHolds } from "./prepareInitialPropHolds";
import { standPosture } from "../../compose/locomotion/stand";

/*
 * A performer's person as a performance starts resolving it
 * (`HumanPerformanceState`): standing where the performer is placed, holding
 * the props declared held by it from the film's start
 * (`prepareInitialPropHolds`), its skill resolved from the chain seed, no
 * action placed, its always-on layers in place
 * (a windowed layer waits until the schedule gives its instants), and the
 * reader its layers are written by.
 * Parameter self: The performance's state the person's layer reader reads.
 * Parameter performer: The performer.
 * Parameter seed: The performance seed.
 * Parameter layers: The subject's admitted layer sources.
 * Returns: The person.
 */
export function createHumanPerformancePerson(
  self: IAutoMovieMotionHumanPerformanceState,
  performer: IAutoMovieMotionHumanPerformer,
  seed: string,
  layers: readonly IAutoMovieMotionHumanLayerSource[],
): IAutoMovieMotionHumanSegment.IPerson {
  // The props this performer holds from the film's start, their digits closed
  // on them in the standing posture the first action enters from.
  const held: prepareInitialPropHolds.IHeld[] = prepareInitialPropHolds(
    performer.body,
    performer.subject,
    self.props.values(),
  );
  const standing: IAutoMovieMotionHumanPosture = standPosture(
    performer.body,
    performer.at,
    performer.yaw,
  );
  // A holding arm starts in the carrying posture so the prop rides ahead of
  // the body instead of inside the thigh: the elbow is flexed by the
  // `carry.elbow` default and the forearm comes ahead, the upper arm abducted
  // from the stance's relaxed arm (`stand.relaxed`) as far as that forearm
  // and the hand need to stand clear of the body
  // (`prepareInitialHoldingArm`). The relaxed abduction alone clears a
  // hanging arm's digits, and laid the flexed forearm across the waist.
  // No occurrence overrides a default before the first action.
  const carry: IAutoMovieMotionHumanDefault.Value =
    AutoMovieMotionHumanDefaults.ENTRIES["carry.elbow"].value;
  const elbow: number = typeof carry === "number" ? carry : 0;
  const initial: IAutoMovieMotionHumanPosture =
    held.length === 0
      ? standing
      : {
          ...standing,
          joints: Object.assign(
            { ...standing.joints },
            ...held.map(
              (
                h: prepareInitialPropHolds.IHeld,
              ): IAutoMovieMotionHumanPosture["joints"] => ({
                [`${h.side}UpperArm`]: prepareInitialHoldingArm(
                  performer.body,
                  h.side,
                  elbow,
                ),
                [`${h.side}LowerArm`]: [elbow, 0, 0],
                [`${h.side}Hand`]: [0, 0, 0],
                ...h.fingers,
              }),
            ),
          ),
          limbs: ((): IAutoMovieMotionHumanPosture["limbs"] => {
            // The holding arm is written by its joints, not by a goal.
            const limbs: IAutoMovieMotionHumanPosture["limbs"] = {
              ...standing.limbs,
            };
            for (const h of held) delete limbs[`${h.side}Arm`];
            return limbs;
          })(),
        };
  const skill: IAutoMovieMotionHumanSkill = HumanSkill.resolve(
    performer.proficiency,
    seed,
  );
  const body = performer.body;
  return {
    performer,
    skill,
    segments: [],
    overlays: [],
    initial,
    holds: held.map(
      (
        h: prepareInitialPropHolds.IHeld,
      ): IAutoMovieMotionHumanSegment.IHeld => ({
        side: h.side,
        prop: h.prop,
        fingers: h.fingers,
        offset: h.offset,
        from: -Infinity,
        until: Infinity,
      }),
    ),
    stops: new Map(),
    // A windowed layer waits until the schedule gives its instants.
    layers: layers.flatMap(
      (
        source: IAutoMovieMotionHumanLayerSource,
      ): IAutoMovieMotionHumanSegment.ILayered[] =>
        source.type === "wholeFilm"
          ? [{ layer: source.layer, from: -Infinity, to: Infinity, fade: 0 }]
          : [],
    ),
    layer: {
      subject: performer.subject,
      body,
      skill,
      ...(performer.attributes === undefined
        ? {}
        : { attributes: performer.attributes }),
      action: () => undefined,
      aim: (target: IAutoMovieMotionTarget, seconds: number) => {
        // Only a self target, the aiming performer named as a person, or
        // a prop they may carry reads their bones, resolved from the
        // whole posture; every other target reads at most the root and
        // heading, so only the root channel is evaluated for it.
        const posture: IAutoMovieMotionHumanPosture =
          HumanPerformanceRead.posture(
            self,
            performer.subject,
            seconds,
            target.kind === "point" ||
              target.kind === "none" ||
              (target.kind === "person" && target.subject !== performer.subject)
              ? ["root"]
              : undefined,
          );
        return HumanPerformanceAim.aim(
          self,
          target,
          seconds,
          HumanPerformanceAim.frame(
            body,
            posture,
            (
              requested?: ReadonlySet<AutoMovieHumanoidBone>,
            ): Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =>
              poseBones(
                body,
                resolveHumanPosture(
                  body,
                  posture,
                  undefined,
                  undefined,
                  undefined,
                  requested,
                ).pose,
                undefined,
                requested,
              ),
            performer.subject,
          ),
        );
      },
      random: (channel: string) =>
        HumanSkill.stream(skill, performer.subject, "layer", 0, channel),
    },
  };
}
