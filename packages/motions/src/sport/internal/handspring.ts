import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanActionKey,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanGymnasticsWheel,
  IAutoMovieMotionHumanHandspring,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { JUMP_ABSORB } from "../../internal/jump/JUMP_ABSORB";
import { JUMP_RISE } from "../../internal/jump/JUMP_RISE";
import { standEntry } from "../../internal/locomotion/standEntry";
import { prepareExerciseKeyFrom } from "../../internal/exercise-keys/prepareExerciseKeyFrom";
import { exerciseKeyMirror } from "../../internal/exercise-keys/exerciseKeyMirror";
import { exerciseKeyStanding } from "../../internal/exercise-keys/exerciseKeyStanding";
import { exerciseKeyPosed } from "../../internal/exercise-keys/exerciseKeyPosed";
import { prepareExerciseKeyMean } from "../../internal/exercise-keys/prepareExerciseKeyMean";
import { prepareExerciseKeyBlend } from "../../internal/exercise-keys/prepareExerciseKeyBlend";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { prepareStrikingTrunkBones } from "../../internal/striking-body/prepareStrikingTrunkBones";
import { GymnasticsFlight } from "./GymnasticsFlight";
import { prepareGymnasticsRollingWheel } from "../../internal/gymnastics-wheel/prepareGymnasticsRollingWheel";
import { readGymnasticsWheelContacts } from "../../internal/gymnastics-wheel/readGymnasticsWheelContacts";
import { readGymnasticsWheelLaidHeight } from "../../internal/gymnastics-wheel/readGymnasticsWheelLaidHeight";
import { handspringKeys } from "./handspringKeys";
import { handspringLanding } from "../../internal/gymnastics/handspringLanding";
import { prepareGymnasticsPlacement } from "./prepareGymnasticsPlacement";
import { salto } from "./salto";

/*
 * A front handspring: from standing, the body reaches forward into a lunge,
 * turns head over heels in pitch over its hands, leaves them and flies to its
 * feet, landing arched and rising to stand.
 *
 * Two phases, each turning about one axis, the body's left one:
 *
 * 1. Supported: the body rolls as a wheel (`GymnasticsWheel`) over its feet, its
 *    leading foot and its two hands, its shape going from standing to the lunge
 *    `lunged` by the angle `REACH` and from there to the arched line `arched`
 *    by `RELEASE`, where the hands leave. The angle grows with constant angular
 *    acceleration from rest, so it arrives at the release with the rate the
 *    flight keeps.
 * 2. Flight: the centre of mass follows the parabola of the velocity the wheel
 *    gave it at the release, and the arched body keeps turning at the release's
 *    rate, its kept angular momentum, until the centre comes down to the height
 *    it has standing arched at `LAND`. That rate is the one whose turn over
 *    that flight time brings the body from `RELEASE` to `LAND`, found by
 *    bisection, since the flight time itself grows with the rate the wheel
 *    throws the centre at.
 *
 * Landing, the feet are planted where they came down, the body absorbs and
 * rises to stand over the jump's `ABSORB` and `RISE` seconds while its tip
 * comes up from `LAND`, the arched landing of the skill, with the root carrying
 * the touchdown velocity out.
 *
 * A rate past the salto's bound (`salto.RATE`) is refused. With the hands on a
 * prop's `surface` the same law is the vault (`vault`).
 *
 * First pass: the body is rigid through the flight (no repulsion from the
 * shoulders, no change of shape), so its pitch rate and its centre's speed are
 * tied by the wheel's radius and the flight is longer and faster than a
 * gymnast's, who shortens the body and pushes off the hands; the hands and feet
 * are carried by the shape and not laid flat by a solve.
 *
 * Events: `handsDown`, `release` (the hands leave), `touchdown`, `settled` and
 * `relax`.
 */
export namespace handspring {
  /*
   * The action's name.
   */
  export const name: AutoMovieMotionHumanActionKey = "handspring";

  /*
   * Cancel table: from the end, into standing, walking, another handspring or a
   * salto.
   */
  export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] =
    AutoMovieMotionHumanCut.table({
      rows: [
        { target: "stand", window: "fromRelax", blend: "smooth" },
        { target: "walk", window: "fromRelax", blend: "smooth" },
        { target: "handspring", window: "fromRelax", blend: "smooth" },
        { target: "salto", window: "fromRelax", blend: "smooth" },
      ],
    });

  /*
   * The angle by which the lunge is reached, degrees of forward tip
   * (provisional).
   */
  export const REACH: number = 110;

  /*
   * The angle at which the hands leave, degrees of forward tip (provisional:
   * before the handstand, where the wheel still lifts the centre).
   */
  export const RELEASE: number = 145;

  /*
   * The tip at which the feet come down, degrees: arched, the trunk 30 degrees
   * behind upright (provisional).
   */
  export const LAND: number = 330;

  /*
   * Plan a front handspring on the floor.
   * Parameter context: The action's context.
   * Returns: The plan.
   * When the hands do not come down before the release,
   * or no rate up to the bound lands the body.
   */
  export function plan(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanHandspring.IParams>,
  ): IAutoMovieMotionHumanActionPlan {
    return over(context, {
      height: 0,
      support: { kind: "ground" },
      within: (): void => {},
    });
  }

  /*
   * Plan a front handspring whose hands land on a surface.
   * Parameter context: The action's context.
   * Parameter surface: What the hands land on.
   * Parameter landingSurface: Where the feet land. Omitted uses the entry's ground
   * height.
   * Returns: The plan.
   * When the hands do not come down before the release,
   * come down off the surface, or no rate up to the bound lands the body.
   */
  export function over(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanHandspring.IParams>,
    surface: IAutoMovieMotionHumanHandspring.ISurface,
    landingSurface?: IAutoMovieMotionHumanHandspring.ISurface,
  ): IAutoMovieMotionHumanActionPlan {
    const body: IAutoMovieMotionHumanBody = context.body;
    const model: IAutoMovieResolveCenterOfMass.IModel =
      GymnasticsFlight.model(body);
    const left: boolean = context.params.lead !== "right";
    const standing: IAutoMovieMotionHumanPosture = standEntry(context);
    const yaw: number = standing.yaw;
    const makeKey = prepareExerciseKeyFrom(body);
    const lunge: IAutoMovieMotionHumanExerciseKey.IKey =
      handspringKeys.lunged(makeKey);
    const reached: IAutoMovieMotionHumanExerciseKey.IKey = left
      ? lunge
      : exerciseKeyMirror(lunge);
    const line: IAutoMovieMotionHumanExerciseKey.IKey =
      handspringKeys.arched(makeKey);
    const stood: IAutoMovieMotionHumanExerciseKey.IKey =
      exerciseKeyStanding(body);
    const entering = prepareExerciseKeyBlend(stood, reached);
    const arching = prepareExerciseKeyBlend(reached, line);
    const rising = prepareExerciseKeyBlend(line, stood);
    const { share } = AutoMovieEngineMotionSampling.prepareMinimumJerk();

    // The shape at an angle of forward tip.
    function shaped(angle: number): IAutoMovieMotionHumanPosture {
      return {
        ...exerciseKeyPosed(
          angle <= REACH
            ? entering(share(angle / REACH))
            : arching(share((angle - REACH) / (RELEASE - REACH))),
          yaw,
        ),
        pitch: angle,
      };
    }

    // The spokes: both feet, the leading foot, the other, both hands.
    const footBones: readonly AutoMovieHumanoidBone[] = [
      "leftFoot",
      "rightFoot",
    ];
    const entered: IAutoMovieResolvedBones = preparePoseBones(
      body,
      footBones,
    )(context.entry.pose);
    const ankle: number =
      (entered[AutoMovieEngineBoneIndex.leftFoot]!.worldPosition.y +
        entered[AutoMovieEngineBoneIndex.rightFoot]!.worldPosition.y) /
      2;
    const ground: IAutoMovieMotionHumanContactWindow.ISupport = {
      kind: "ground",
    };
    const riseOfMat: number =
      landingSurface === undefined
        ? 0
        : landingSurface.height - (ankle - body.measure.ankleHeight);
    const spokes: IAutoMovieMotionHumanGymnasticsWheel.ISpoke[] = [
      { bones: ["leftFoot", "rightFoot"], height: ankle, support: ground },
      {
        bones: [left ? "leftFoot" : "rightFoot"],
        height: ankle,
        support: ground,
      },
      {
        bones: [left ? "rightFoot" : "leftFoot"],
        height: ankle,
        support: ground,
      },
      {
        bones: ["leftHand", "rightHand"],
        height: surface.height + readGymnasticsWheelLaidHeight(body),
        support: surface.support,
      },
    ];
    const hands: number = 3;
    const wheel: IAutoMovieMotionHumanGymnasticsWheel.IWheel =
      prepareGymnasticsRollingWheel({
        body,
        shaped,
        spokes,
        start: standing.root,
        until: RELEASE,
        step: STEP,
      });
    function placedAt(angle: number): IAutoMovieMotionHumanPosture {
      return {
        ...shaped(angle),
        root: wheel.root(angle),
      };
    }

    // The hands must bear by the release, on the surface.
    const down: IAutoMovieMotionHumanGymnasticsWheel.IRow | undefined =
      wheel.rows.find(
        (row: IAutoMovieMotionHumanGymnasticsWheel.IRow): boolean =>
          row.bears === hands,
      );
    if (down === undefined || wheel.rows.at(-1)!.bears !== hands)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "hands",
        value: surface.height,
        reason: `the hands do not bear on a surface ${surface.height.toFixed(2)} m high by the release at ${RELEASE} degrees of tip`,
        fix: "lower the surface, or place the hands' support where the lunge reaches",
      });
    const placing: IAutoMovieResolvedBones = prepareStrikingTrunkBones(body, [
      "leftHand",
      "rightHand",
    ])(placedAt(down.angle));
    surface.within(
      AutoMovieEngineVector3.prepareLerp(
        placing[AutoMovieEngineBoneIndex.leftHand]!.worldPosition,
        placing[AutoMovieEngineBoneIndex.rightHand]!.worldPosition,
      )(0.5),
    );

    // The release: the centre and its change with the angle, per degree.
    const centre = GymnasticsFlight.prepareCentre(body, model);
    const cr: IAutoMovieVector3 = centre(placedAt(RELEASE));
    const slope: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      cr,
      centre(placedAt(RELEASE - 1)),
    );

    // The landing's centre height: the arched body at `LAND` stood on its
    // ankles.
    const landing: IAutoMovieMotionHumanPosture = {
      ...exerciseKeyPosed(line, yaw),
      pitch: LAND,
    };
    const feet: IAutoMovieVector3 = prepareExerciseKeyMean(
      body,
      footBones,
    )(landing);
    const standingOn: IAutoMovieMotionHumanPosture = {
      ...landing,
      root: { x: 0, y: ankle + riseOfMat - feet.y, z: 0 },
    };
    const height: number = centre(standingOn).y;

    // The rate, degrees a second, whose turn over the fall time reaches the
    // landing tip.
    const turn: number = LAND - RELEASE;
    function miss(rate: number): number {
      const t: number | null = GymnasticsFlight.fall(
        cr.y,
        slope.y * rate,
        height,
      );
      return t === null ? -turn : rate * t - turn;
    }
    // No rate the body can turn at (the salto's bound) lands it: the turn it
    // makes at the bound falls short. A higher top to push from gives the
    // flight more time; the floor has no other surface, so a floor
    // handspring is refused on the base it is thrown from.
    const bound: number = salto.RATE * 360;
    const boundMiss: number = miss(bound);
    if (boundMiss < 0) {
      const reached: number = boundMiss + turn;
      const prop: boolean = surface.support.kind === "prop";
      throw new AutoMovieMotionHumanRefusal({
        kind: prop ? "reach" : "base",
        axis: prop ? "on" : "base",
        value: prop ? surface.height : reached,
        feasible: prop
          ? {
              kind: "range",
              minimum: surface.height,
              maximum: null,
              unit: "m",
              open: "minimum",
            }
          : { kind: "range", minimum: turn, maximum: null, unit: "degrees" },
        reason: `turning at its fastest, ${bound} degrees a second, the body turns ${reached.toFixed(0)} of the ${turn} degrees from ${RELEASE} to ${LAND} before its centre comes down${prop ? `, pushing from a top ${surface.height.toFixed(2)} m high` : " from the floor"}`,
        fix: prop
          ? "vault from a higher top, whose push gives the flight the time to turn"
          : "throw it over a vault's top (`vault`), whose push gives the flight the time to turn, or answer with a round-off or a salto",
      });
    }
    let low: number = 1;
    let high: number = bound;
    for (let i: number = 0; i < 40; i++) {
      const middle: number = (low + high) / 2;
      if (miss(middle) < 0) low = middle;
      else high = middle;
    }
    const rate: number = high;
    const velocity: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      slope,
      rate,
    );
    const flight: number = GymnasticsFlight.fall(cr.y, velocity.y, height)!;

    // Timing: constant angular acceleration from rest to the release's rate.
    const support: number = (2 * RELEASE) / rate;
    const touchdown: number = support + flight;
    const settled: number = touchdown + JUMP_ABSORB;
    const duration: number = settled + JUMP_RISE;
    function angleAt(t: number): number {
      return RELEASE * Math.min(1, t / support) ** 2;
    }
    function ratio(angle: number): number {
      return (support * Math.sqrt(angle / RELEASE)) / duration;
    }

    // The flight posture at the seconds since the release.
    const placeFlight: ReturnType<typeof prepareGymnasticsPlacement> =
      prepareGymnasticsPlacement(body, model, exerciseKeyPosed(line, yaw));
    const flightAt = GymnasticsFlight.prepareAt(cr, velocity);
    function flying(t: number): IAutoMovieMotionHumanPosture {
      return placeFlight(
        { yaw: yaw + line.yaw, pitch: RELEASE + rate * t, roll: line.roll },
        flightAt(t),
      );
    }

    const after: ReturnType<typeof handspringLanding> = handspringLanding({
      body,
      standing,
      entered,
      footBones,
      landingSurface,
      riseOfMat,
      yaw,
      flying,
      flight,
      rising,
      land: LAND,
    });

    const contacts: IAutoMovieMotionHumanContactWindow[] = [
      ...readGymnasticsWheelContacts(wheel, spokes, ratio),
      ...(["leftFoot", "rightFoot"] as const).map(
        (part: OverContactsPart): IAutoMovieMotionHumanContactWindow => ({
          part,
          kind: "plant",
          start: touchdown / duration,
          end: 1,
          support: landingSurface?.support ?? ground,
        }),
      ),
    ];
    const events: IAutoMovieMotionEvent[] = [
      { name: "handsDown", time: (ratio(down.angle)) * duration },
      { name: "release", time: support },
      { name: "touchdown", time: touchdown },
      { name: "settled", time: settled },
      { name: "relax", time: duration },
    ];
    return {
      end: duration,
      events,
      contacts,
      contact: "touchdown",
      posture: (t: number): IAutoMovieMotionHumanPosture => {
        const clamped: number = Math.min(duration, Math.max(0, t));
        if (clamped < support) return placedAt(angleAt(clamped));
        if (clamped < touchdown) return flying(clamped - support);
        return after(clamped - touchdown);
      },
    };
  }

  /*
   * The angle between two rows of the wheel's table, degrees.
   */
  const STEP: number = 5;
}

/*
 * The alternatives of `OverContactsPart`'s site.
 */
type OverContactsPart = "leftFoot" | "rightFoot";
