import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanActionKey,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanChiSau,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { composeMotionHumanAction } from "../../internal/phase-clock/composeMotionHumanAction";
import { humanBaseStill } from "../../internal/stance-preparation/humanBaseStill";
import { motionClock } from "../../internal/phase-clock/motionClock";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanHandShape } from "../../internal/hand-kinematics/presets/HumanHandShape";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { prepareStrikingFistRotation } from "../../internal/striking-body/prepareStrikingFistRotation";

/*
 * Wing chun's rolling chi sau (`IAutoMovieMotionHumanChiSau`): both wrists held
 * on the two contacts between the partners, each partner's left wrist over the
 * partner's right, the contacts rolling a small vertical circle in the line
 * half a cycle apart, so the wrists stay one wrist's thickness apart through
 * every roll.
 *
 * Both partners derive the same contacts from the two placed marks: the middle
 * between their roots at the mean of their lower chest heights, a shoulder's
 * width apart across the line. Everyone's left forearm lies on top, so on each
 * side one forearm is over the other. The arms blend in from the entry's goals
 * over `BLEND` seconds and end the roll on its own goals, open-handed; the feet
 * stay planted.
 */
export namespace chiSau {
  /*
   * Action key.
   */
  export const name: AutoMovieMotionHumanActionKey = "chiSau";

  /*
   * Cancel table: none; the drill runs to its end.
   */
  export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] = {};

  /*
   * One roll cycle, seconds (provisional).
   */
  export const CYCLE: number = 1.2;

  /*
   * The roll circle's radius as a share of stature (provisional).
   */
  export const RADIUS: number = 0.035;

  /*
   * The contacts' half spacing across the line as a share of stature
   * (provisional).
   */
  export const HALF: number = 0.07;

  /*
   * A wrist's radius as a share of stature, from the joint to its surface.
   */
  export const WRIST: number = 0.015;

  /*
   * The arms' blend in and out, seconds.
   */
  export const BLEND: number = 0.5;

  /*
   * Chi sau's timetable: `count` cycles of `CYCLE` (four by default) unless a
   * duration is given, joined and parted over a blend of `BLEND` or a quarter
   * of the whole, whichever is shorter.
   * Parameter p: The cycles and the duration.
   * Returns: The clock with `joined` and `parted`.
   */
  export function timetable(
    p: Pick<IAutoMovieMotionHumanChiSau.IParams, "count" | "duration">,
  ): IAutoMovieMotionClock {
    const duration: number = p.duration ?? (p.count ?? 4) * CYCLE;
    const blend: number = Math.min(BLEND, duration / 4);
    return motionClock(duration, [
      { name: "joined", time: blend },
      { name: "parted", time: duration - blend },
    ]);
  }
  /*
   * Plan chi sau.
   * Parameter context: The action's context.
   * Returns: The plan.
   * When the partner is the performer.
   */
  export function plan(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanChiSau.IParams>,
  ): IAutoMovieMotionHumanActionPlan {
    const p: IAutoMovieMotionHumanChiSau.IParams = context.params;
    if (p.partner === context.subject)
      throw new AutoMovieMotionHumanRefusal({
        kind: "participant",
        axis: "partner",
        value: p.partner,
        reason: "chi sau needs two different performers",
        fix: "name the other performer as the partner",
      });
    const body: IAutoMovieMotionHumanBody = context.body;
    const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
    const clock: IAutoMovieMotionClock = timetable(p);
    const duration: number = clock.end;
    const cycles: number = p.count ?? 4;
    const sweep: number = 2 * Math.PI * cycles;
    const first: boolean = context.subject < p.partner;
    const joining: (t: number) => number = clock.ratio("start", "joined");

    // The roll reads the partner's placed root, so it is solved when the plan
    // is prepared; a read before builds it afresh and keeps nothing.
    // Each partner reads the other's root, whose posture reads this one's:
    // while this roll is being built, a read of it gives the arms as they
    // are, which leaves the root it was asked for unchanged.
    let building: boolean = false;
    function build(): IRoll | null {
      if (building) return null;
      building = true;
      try {
        return lay();
      } finally {
        building = false;
      }
    }
    function lay(): IRoll {
      const partner: IAutoMovieMotionHumanPerformerReader = context.performer(
        p.partner,
      );
      const there: IAutoMovieVector3 = partner.root(context.offset).position;
      const here: IAutoMovieVector3 = entry.root;
      const forward: IAutoMovieVector3 = AutoMovieEngineVector3.normalize({
        x: there.x - here.x,
        y: 0,
        z: there.z - here.z,
      });
      const left: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.cross(UP, forward),
      );
      const stature: number =
        0.5 * (body.measure.stature + partner.body.measure.stature);
      const height: number =
        0.5 * (body.measure.chestHeight + partner.body.measure.chestHeight) -
        0.03 * stature;
      const middle: IAutoMovieVector3 = {
        x: 0.5 * (here.x + there.x),
        y: height,
        z: 0.5 * (here.z + there.z),
      };
      // The first subject's left is side A, rolling at phase 0; the second
      // subject's right is the same side.
      function mine(side: AutoMovieHumanSide): number {
        return (side === "left") === first ? 0 : Math.PI;
      }
      return {
        centre: {
          left: AutoMovieEngineVector3.add(
            middle,
            AutoMovieEngineVector3.scale(left, HALF * stature),
          ),
          right: AutoMovieEngineVector3.add(
            middle,
            AutoMovieEngineVector3.scale(left, -HALF * stature),
          ),
        },
        line: first ? forward : AutoMovieEngineVector3.scale(forward, -1),
        forward,
        left,
        phase: { left: mine("left"), right: mine("right") },
      };
    }

    const stature: number = body.measure.stature;
    function prepareArm(side: AutoMovieHumanSide) {
      const limb: `${AutoMovieHumanSide}Arm` = `${side}Arm`;
      // The arm leaves from the entry's goal, or from its displayed wrist and
      // elbow when the entry wrote none.
      const shown: IAutoMovieResolvedBones = preparePoseBones(body, [
        `${side}LowerArm`,
        `${side}Hand`,
      ])(context.entry.pose);
      const from: IAutoMovieHumanLimbGoal = entry.limbs[limb] ?? {
        point: shown[AutoMovieEngineBoneIndex[`${side}Hand`]]!.worldPosition,
        bend: shown[AutoMovieEngineBoneIndex[`${side}LowerArm`]]!.worldPosition,
        rotation: shown[AutoMovieEngineBoneIndex[`${side}Hand`]]!.worldRotation,
      };
      const fist: ReturnType<typeof prepareStrikingFistRotation> =
        prepareStrikingFistRotation(body, side);
      const radius: number = RADIUS * stature;
      const over: number = side === "left" ? 1 : -1;
      const wrist: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
        UP,
        over * WRIST * stature,
      );
      const palm: IAutoMovieVector3 = AutoMovieEngineVector3.scale(UP, -over);
      function prepareGoal(r: IRoll): (t: number) => IAutoMovieHumanLimbGoal {
        const centre: IAutoMovieVector3 = r.centre[side];
        const phase: number = r.phase[side];
        const outward: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
          r.left,
          over,
        );
        const bend: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
          AutoMovieEngineVector3.normalize(
            AutoMovieEngineVector3.add(
              AutoMovieEngineVector3.add(
                AutoMovieEngineVector3.scale(r.forward, -0.7),
                AutoMovieEngineVector3.scale(UP, -0.5),
              ),
              AutoMovieEngineVector3.scale(outward, 0.3),
            ),
          ),
          body.measure.forearm,
        );
        const rotation = fist(r.forward, palm);
        return (t): IAutoMovieHumanLimbGoal => {
          const theta: number = (sweep * t) / duration + phase;
          const contact: IAutoMovieVector3 = AutoMovieEngineVector3.add(
            centre,
            AutoMovieEngineVector3.add(
              AutoMovieEngineVector3.scale(UP, radius * Math.sin(theta)),
              AutoMovieEngineVector3.scale(
                r.line,
                radius * (Math.cos(theta) - 1),
              ),
            ),
          );
          const point: IAutoMovieVector3 = AutoMovieEngineVector3.add(
            contact,
            wrist,
          );
          return {
            point,
            bend: AutoMovieEngineVector3.add(point, bend),
            rotation,
          };
        };
      }
      // The hand lies open on the partner's forearm, the thumb along it.
      const open: IAutoMovieMotionHumanPosture["joints"] = HumanHandShape(
        side,
        "flat",
      );
      function primitive(
        read: (t: number) => IAutoMovieHumanLimbGoal | null,
      ): IAutoMovieMotionHumanPrimitive {
        return {
          channels: [limb, `${side}Hand`],
          start: 0,
          end: duration,
          write: (
            posture: IAutoMovieMotionHumanPosture,
            t: number,
          ): IAutoMovieMotionHumanPosture => {
            const target: IAutoMovieHumanLimbGoal | null = read(t);
            if (target === null) return posture;
            // The arms join the roll and end it on its own goals; the action
            // that follows takes them from there.
            const w: number = joining(t);
            const placed: IAutoMovieHumanLimbGoal =
              w >= 1
                ? target
                : {
                    point: AutoMovieEngineVector3.prepareLerp(
                      from.point,
                      target.point,
                    )(w),
                    bend: AutoMovieEngineVector3.prepareLerp(
                      from.bend,
                      target.bend,
                    )(w),
                    ...(from.rotation === undefined
                      ? { rotation: target.rotation }
                      : {
                          rotation: AutoMovieEngineQuaternion.prepareSlerp(
                            from.rotation,
                            target.rotation!,
                          )(w),
                        }),
                  };
            return {
              ...posture,
              joints: { ...posture.joints, ...open },
              limbs:
                side === "left"
                  ? { ...posture.limbs, leftArm: placed }
                  : { ...posture.limbs, rightArm: placed },
            };
          },
        };
      }
      return { prepareGoal, primitive };
    }

    const contacts: IAutoMovieMotionHumanContactWindow[] = [
      {
        part: "leftFoot",
        kind: "plant",
        start: 0,
        end: 1,
        support: { kind: "ground" },
      },
      {
        part: "rightFoot",
        kind: "plant",
        start: 0,
        end: 1,
        support: { kind: "ground" },
      },
    ];
    const base: IAutoMovieMotionHumanActionPlan = humanBaseStill(
      duration,
      entry,
      contacts,
    );
    const left: ReturnType<typeof prepareArm> = prepareArm("left");
    const right: ReturnType<typeof prepareArm> = prepareArm("right");
    function compose(roll: IRoll | null): IAutoMovieMotionHumanActionPlan {
      function prepareWriter(
        arm: ReturnType<typeof prepareArm>,
      ): IAutoMovieMotionHumanPrimitive {
        return arm.primitive(
          roll === null
            ? (t) => {
                const available: IRoll | null = build();
                return available === null
                  ? null
                  : arm.prepareGoal(available)(t);
              }
            : arm.prepareGoal(roll),
        );
      }
      return composeMotionHumanAction({
        base,
        clock,
        primitives: [prepareWriter(left), prepareWriter(right)],
      });
    }
    return {
      ...compose(null),
      prepare: (): IAutoMovieMotionHumanActionPlan => {
        const roll: IRoll | null = build();
        const composed: IAutoMovieMotionHumanActionPlan = compose(roll);
        return composed.prepare?.() ?? composed;
      },
    };
  }
}

/*
 * The world's up.
 */
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/*
 * The shared geometry of the two rolling contacts.
 */
interface IRoll {
  /*
   * Each of this performer's sides' contact centre, world metres.
   */
  centre: Readonly<Record<AutoMovieHumanSide, IAutoMovieVector3>>;

  /*
   * The roll's in-line axis, shared by both partners: from the first subject
   * toward the second.
   */
  line: IAutoMovieVector3;

  /*
   * This performer's forward, toward the partner.
   */
  forward: IAutoMovieVector3;

  /*
   * This performer's left.
   */
  left: IAutoMovieVector3;

  /*
   * The roll phase offset of each of this performer's sides, radians, shared by
   * the side's two forearms.
   */
  phase: Readonly<Record<AutoMovieHumanSide, number>>;
}
