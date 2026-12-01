import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineRomTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanActionKey,
  AutoMovieMotionHumanChannel,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanLegTouch,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTarget,
  IAutoMoviePoseResolution,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanArmTrajectory } from "../../compose/internal/AutoMovieMotionHumanArmTrajectory";
import { AutoMovieMotionHumanBase } from "../../compose/internal/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanTarget } from "../../compose/internal/AutoMovieMotionHumanTarget";
import { motionHumanTiming } from "../../compose/internal/motionHumanTiming";
import { prepareHumanPostureCorrection } from "../../compose/internal/prepareHumanPostureCorrection";
import { prepareSupportCorrection } from "../../compose/locomotion/prepareSupportCorrection";
import { HumanBalance } from "../../everyday/internal/HumanBalance";
import { prepareGroundedBalance } from "../../everyday/internal/prepareGroundedBalance";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanBound } from "../../law/internal/HumanBound";
import { HumanPhysics } from "../../law/internal/HumanPhysics";
import { HumanArmTrajectoryTerms } from "../../posture/internal/HumanArmTrajectoryTerms";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { poseBones } from "../../posture/internal/poseBones";
import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { prepareHumanPostureProjection } from "../../posture/internal/prepareHumanPostureProjection";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { touchClock } from "./touchClock";

/*
 * A touch with the leg while standing (effectors below the hip): the toes, the
 * heel or the knee of one leg is brought onto a place and held there, the other
 * leg bearing the body.
 *
 * The body first moves over its standing foot: the root is shifted level until
 * the pelvis stands over that ankle, or, with balance asked
 * (`IAutoMovieMotionHumanBalance`), until the centre of mass does
 * (`HumanBalance.prepareCentre`), the standing leg keeping its planted goal.
 * The moving leg is then a goal of the posture resolver, as an arm is: for the
 * toes and the heel the ankle is placed so that part of the foot, read in the
 * foot's rest frame and turned as the foot stood at the entry, lies on the
 * place; for the knee the thigh's length fixes where the hip must be, so the
 * root is shifted further along the level line to the place until the knee, the
 * leg's bend hint, is exactly a thigh from the displayed hip, and the shank
 * hangs from it with the foot left free, since a foot held as it stood would
 * state another plane for the knee. A place the leg does not reach so is
 * refused.
 *
 * Events: `ready` on the place, `strokeEnd` and `relax` at the hold's end, as a
 * touch's. The leg may be cut from `relax` on.
 *
 * First pass: the foot's parts are offsets of the ankle (provisional where
 * marked), the shin is the round kick's and has no slow stroke here, the
 * contact is not declared as a window, and the standing balance is the static
 * one, not checked through the lift.
 */
export namespace legTouch {
  /*
   * The action's name.
   */
  export const name: AutoMovieMotionHumanActionKey = "legTouch";

  /*
   * Cancel table: the leg is left once it starts back.
   */
  export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] = {
    any: [
      { window: { start: "relax", end: 1 }, kind: "inertialize", entry: 0 },
    ],
  };

  /*
   * How far the knee's joint centre lies under its front skin, metres
   * (provisional).
   */
  export const KNEE: number = 0.05;

  /*
   * How far behind the ankle's joint the heel's pad lies, metres (provisional).
   */
  export const HEEL: number = 0.04;

  /*
   * The farthest the root is shifted along the level line to put the knee a
   * thigh from the hip, metres (provisional).
   */
  export const SHIFT: number = 0.25;

  /*
   * The place tolerance the balance shift and the knee's placement settle to,
   * metres: the limb solver's own (`HumanArmTrajectoryTerms.TOLERANCE`, a
   * millimetre).
   */
  export const TOLERANCE: number = HumanArmTrajectoryTerms.TOLERANCE / 1000;

  /*
   * Plan a touch with the leg.
   * Parameter context: The action's context.
   * Returns: The plan.
   * When the hold is negative, the centre of mass does
   * not settle over the standing ankle, or the knee cannot be put on the
   * place by shifting the root within `SHIFT` to the solver's place
   * tolerance.
   */
  export function plan(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLegTouch.IParams>,
  ): IAutoMovieMotionHumanActionPlan {
    const p: IAutoMovieMotionHumanLegTouch.IParams = context.params;
    const body = context.body;
    const part: IAutoMovieMotionHumanLegTouch.With = p.with ?? "toes";
    const side: AutoMovieHumanSide = p.side ?? "right";
    const standing: AutoMovieHumanSide = side === "right" ? "left" : "right";
    const hold: number = p.hold ?? 0.5;
    HumanBound.least("hold", hold, 0, "s");
    const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
    const foot = context.entry.feet[side];
    const place: IAutoMovieMotionHumanTarget.IPlace =
      AutoMovieMotionHumanTarget.resolve(
        context,
        p.target,
        context.start,
        entry,
        AutoMovieMotionHumanTarget.DEFAULTS.ahead,
      );
    function level(v: IAutoMovieVector3): IAutoMovieVector3 {
      return {
        x: v.x,
        y: 0,
        z: v.z,
      };
    }

    // The root over the standing ankle, with the moving leg's goal `at`.
    function moved(
      posture: IAutoMovieMotionHumanPosture,
      shift: IAutoMovieVector3,
      goal?: IAutoMovieHumanLimbGoal,
    ): IAutoMovieMotionHumanPosture {
      return {
        ...posture,
        root: AutoMovieEngineVector3.add(posture.root, shift),
        ...(goal === undefined
          ? {}
          : { limbs: { ...posture.limbs, [`${side}Leg`]: goal } }),
      };
    }
    const ankle: IAutoMovieVector3 = context.entry.feet[standing].ankle;
    const resolution: ReturnType<typeof prepareHumanPoseResolution> =
      prepareHumanPoseResolution();
    const projection: ReturnType<typeof prepareHumanPostureProjection> =
      prepareHumanPostureProjection(body);

    // The entry geometry places the pelvis over the stance ankle. Active corrections use the resulting foot support.
    const over: IAutoMovieVector3 = level(
      AutoMovieEngineVector3.subtract(
        ankle,
        AutoMovieEngineVector3.add(
          entry.root,
          AutoMovieEngineQuaternion.rotateVector(
            humanPostureHeading(entry),
            body.rest.get("hips")!,
          ),
        ),
      ),
    );
    // The moving leg's goal on the place.
    function rest(bone: PlanRestBone): IAutoMovieVector3 {
      return body.rest.get(`${side}${bone}`)!;
    }

    // The leg's two lengths are this body's own, between its rest joints: the
    // knee falls on its place only on the circle those lengths allow.
    const thigh: number = AutoMovieEngineVector3.distance(
      rest("LowerLeg"),
      rest("UpperLeg"),
    );
    const shank: number = AutoMovieEngineVector3.distance(
      rest("Foot"),
      rest("LowerLeg"),
    );
    function turned(local: IAutoMovieVector3): IAutoMovieVector3 {
      return AutoMovieEngineQuaternion.rotateVector(foot.rotation, local);
    }
    // The hip as the body displays it under a shift: the pelvis is fitted
    // over the planted leg, so the hip is read, not carried with the root.
    const requested: ReadonlySet<AutoMovieHumanoidBone> =
      new Set<AutoMovieHumanoidBone>([`${side}UpperLeg`]);
    const frames: ReturnType<typeof poseBones.prepare> = poseBones.prepare(
      body,
      requested,
    );
    function hip(by: IAutoMovieVector3): IAutoMovieVector3 {
      return frames(
        resolveHumanPosture.seeded(
          body,
          moved(entry, by),
          undefined,
          {},
          resolution,
          undefined,
          projection,
        ).pose,
        resolution(),
      ).get(`${side}UpperLeg`)!.worldPosition;
    }
    let shift: IAutoMovieVector3 = over;
    let goal: IAutoMovieHumanLimbGoal;
    if (part === "knee") {
      const knee: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        place.point,
        AutoMovieEngineVector3.scale(place.normal, KNEE),
      );
      // The shift that puts the displayed hip a thigh from the knee: the
      // nearer root of the thigh's length along the level line to the knee,
      // taken again from the hip each shift displays, until the hip is a
      // thigh from the knee within the solver's place tolerance; a pass that
      // does not shrink the residual cannot converge and stops the search.
      const initial: IAutoMovieVector3 = hip(shift);
      let current: IAutoMovieVector3 = initial;
      let residual: number = Infinity;
      for (;;) {
        const before: number = residual;
        const from: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          knee,
          current,
        );
        const flat: IAutoMovieVector3 = level(from);
        const line: IAutoMovieVector3 =
          AutoMovieEngineVector3.length(flat) > 1e-6
            ? AutoMovieEngineVector3.normalize(flat)
            : { x: 0, y: 0, z: 1 };
        const along: number = AutoMovieEngineVector3.dot(from, line);
        const inside: number =
          along ** 2 - (AutoMovieEngineVector3.dot(from, from) - thigh ** 2);
        // No level shift puts the hip a thigh from the knee.
        if (inside < 0) {
          residual = Math.abs(
            AutoMovieEngineVector3.distance(knee, current) - thigh,
          );
          break;
        }
        const root: number = Math.sqrt(inside);
        const far: number = [along - root, along + root].sort(
          (a: number, b: number): number => Math.abs(a) - Math.abs(b),
        )[0]!;
        shift = AutoMovieEngineVector3.add(
          shift,
          AutoMovieEngineVector3.scale(line, far),
        );
        current = hip(shift);
        residual = Math.abs(
          AutoMovieEngineVector3.distance(knee, current) - thigh,
        );
        if (AutoMovieEngineVector3.distance(shift, over) > SHIFT) break;
        if (residual <= TOLERANCE || residual >= before) break;
      }
      if (
        AutoMovieEngineVector3.distance(shift, over) > SHIFT ||
        residual > TOLERANCE
      )
        throw new AutoMovieMotionHumanRefusal({
          kind: "reach",
          axis: "target",
          value: `${(AutoMovieEngineVector3.distance(knee, initial) * 1000).toFixed(0)} mm`,
          feasible: { kind: "alternatives", values: ["a nearer place"] },
          reason: `The knee is a thigh of ${(thigh * 1000).toFixed(0)} mm from the hip, and the place lies ${(AutoMovieEngineVector3.distance(knee, initial) * 1000).toFixed(0)} mm from it, which a shift of the body within ${(SHIFT * 1000).toFixed(0)} mm does not close (the hip stays ${(residual * 1000).toFixed(0)} mm off the thigh's length)`,
          fix: "stand nearer the place, or aim the knee at a place at the hip's height or below",
        });
      const line: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        level(AutoMovieEngineVector3.subtract(knee, current)),
      );
      const down: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.subtract(
          { x: 0, y: -1, z: 0 },
          AutoMovieEngineVector3.scale(line, 0.5),
        ),
      );
      // No rotation is asked of the foot: a foot turned as it stood would
      // state the knee's plane against the bend point.
      goal = {
        point: AutoMovieEngineVector3.add(
          knee,
          AutoMovieEngineVector3.scale(down, shank),
        ),
        bend: knee,
      };
    } else {
      const local: IAutoMovieVector3 =
        part === "toes"
          ? AutoMovieEngineVector3.subtract(rest("Toes"), rest("Foot"))
          : { x: 0, y: -rest("Foot").y, z: -HEEL };
      goal = {
        point: AutoMovieEngineVector3.subtract(place.point, turned(local)),
        rotation: foot.rotation,
        // The knee ahead of the hip, as the foot stood at the entry.
        bend: AutoMovieEngineVector3.add(
          hip(shift),
          turned({ x: 0, y: 0, z: thigh }),
        ),
      };
    }

    // The clock: out, the hold, back.
    const clock: IAutoMovieMotionClock = touchClock.phrase(context, {
      reach:
        1.5 *
        motionHumanTiming.transport(
          AutoMovieEngineVector3.distance(goal.point, foot.ankle),
        ),
      hold,
      fixed: true,
    });
    const reach: number = clock.at("ready");
    const relax: number = clock.at("relax");
    const duration: number = clock.duration;
    const base: IAutoMovieMotionHumanActionPlan =
      AutoMovieMotionHumanBase.under(context, duration);
    const lift: number = 0.05;
    const events: IAutoMovieMotionHumanActionPlan["events"] = [
      { name: "ready", share: reach / duration },
      { name: "strokeStart", share: reach / duration },
      { name: "strokeEnd", share: relax / duration },
      { name: "relax", share: relax / duration },
    ];
    const window: IAutoMovieMotionHumanBalance.Window = HumanPhysics.prepare(
      p,
      {},
      context.start,
      { duration, events },
      context.instant,
    );
    const contacts: IAutoMovieMotionHumanContactWindow[] = base.contacts.filter(
      (c: IAutoMovieMotionHumanContactWindow): boolean =>
        c.part !== `${side}Foot`,
    );
    const adjust: ReturnType<typeof prepareGroundedBalance> =
      window?.by === "hips" && part === "knee"
        ? prepareSupportCorrection(body, window, { duration, contacts }, [
            `${side}LowerLeg`,
          ])
        : prepareGroundedBalance(body, window, () => [standing]);

    // The leg's posture before the correction at a second.
    function rawAt(
      t: number,
      source?: IAutoMoviePoseResolution.ISource,
      nativeProjection?: IAutoMovieMotionHumanPosture.Projection,
    ): IAutoMovieMotionHumanPosture {
      const s: number = clock.envelope(["start", "ready"], ["relax", "end"], t);
      return moved(
        base.posture(t, undefined, source, nativeProjection),
        AutoMovieEngineVector3.scale(shift, s),
        {
          point: AutoMovieEngineVector3.add(
            AutoMovieEngineVector3.add(
              foot.ankle,
              AutoMovieEngineVector3.scale(
                AutoMovieEngineVector3.subtract(goal.point, foot.ankle),
                s,
              ),
            ),
            { x: 0, y: lift * Math.sin(Math.PI * s), z: 0 },
          ),
          ...(goal.rotation === undefined ? {} : { rotation: goal.rotation }),
          // The hint rides the root, which is short of its full shift by 1 - s.
          bend: AutoMovieEngineVector3.subtract(
            goal.bend,
            AutoMovieEngineVector3.scale(shift, 1 - s),
          ),
          ...(s === 0 ? { planted: true } : {}),
        },
      );
    }

    // The correction is solved at its knots, the reach's and the relax's
    // ends among them, and read from their trajectory
    // (`prepareHumanPostureCorrection`).
    const corrected: (
      posture: IAutoMovieMotionHumanPosture,
      seconds: number,
    ) => IAutoMovieMotionHumanPosture =
      window === null
        ? (
            posture: IAutoMovieMotionHumanPosture,
          ): IAutoMovieMotionHumanPosture => posture
        : prepareHumanPostureCorrection(
            (t: number): IAutoMovieMotionHumanPosture => rawAt(t),
            window,
            [reach, relax],
            (
              posture: IAutoMovieMotionHumanPosture,
              t: number,
            ): IAutoMovieMotionHumanPosture => adjust(posture, t),
            {
              root: HumanBalance.TOLERANCE,
              angle: AutoMovieEngineRomTolerance,
              step: AutoMovieMotionHumanArmTrajectory.STEP,
            },
          );
    return {
      duration,
      events,
      ...HumanPhysics.declared(context.params, window),
      contacts,
      posture: (
        seconds: number,
        _channels?: readonly AutoMovieMotionHumanChannel[],
        source?: IAutoMoviePoseResolution.ISource,
        nativeProjection?: IAutoMovieMotionHumanPosture.Projection,
      ): IAutoMovieMotionHumanPosture => {
        const t: number = Math.min(duration, Math.max(0, seconds));
        return corrected(rawAt(t, source, nativeProjection), t);
      },
    };
  }
}

/*
 * The alternatives of `PlanRestBone`'s site.
 */
type PlanRestBone = "UpperLeg" | "LowerLeg" | "Foot" | "Toes";
