import {
  AutoMovieEngineGeometry,
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBallSport,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanIntercept,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlacedAction,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionPropLaunch,
  IAutoMoviePhysicalShapeSphere,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanCut } from "../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanEntry } from "../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanFrame } from "../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanHand } from "../authoring/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanHandFrame } from "../authoring/AutoMovieMotionHumanHandFrame";
import { AutoMovieMotionHumanIntercept } from "../authoring/AutoMovieMotionHumanIntercept";
import { AutoMovieMotionHumanLook } from "../authoring/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanPhases } from "../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanTrunk } from "../authoring/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";

/** Court action templates and basketball possession and rim targets. */
export namespace AutoMovieMotionHumanCourt {
  /** A planted chest pass with a held ball and a world-space arrival. */
  export interface IChestPass {
    /** The held, portable, drag-free sphere with a `grip` site at its centre. */
    prop: string;

    /** Where the ball's centre is aimed, in world metres. */
    at: IAutoMovieVector3;

    /** Positive flight seconds to `at`, 0.42 when absent. */
    flightDuration?: number;

    /** Pace and hold of the delivery and recovery, on the action clock. */
    manner?: IAutoMovieMotionHumanBallSport.IParams["manner"];
  }

  /**
   * Push a held ball from the chest with a planted base and two-arm finish.
   *
   * The hands that enter with the ball carry its centre through `ready` and
   * release it at `stroke`, 0.76 arm lengths ahead of the displayed
   * shoulders' midpoint. The palms face each other through the push, and a
   * free hand joins without taking custody. The palms turn during the
   * follow-through to `strokeEnd`, stay out through `relax` and return by
   * `end`. The neutral events are at 0.37 s (`ready` and
   * `strokeStart`), 0.61 s (`stroke`), 0.83 s (`strokeEnd`) and 1.68 s
   * (`relax`), ending at 2.02 s. The head's look adds `gazeOn` and
   * `settled`. Manner scales the action spans. Playback aims from the
   * displayed ball centre at release, with target and flight seconds
   * independent of pace and the seed.
   *
   * @param context The standing performer, ball in one or both hands and aim.
   * @returns The prepared delivery with `stroke` decisive and one launch.
   * @throws {AutoMovieMotionHumanRefusal} For an overlay or unsupported base,
   *   an occupied supporting hand, an unsuitable ball, a nonpositive flight
   *   duration, or a delivery pose the arms cannot reach.
   * @see https://assets.fiba.basketball/image/upload/documents-corporate-wabc-coaching-level-manuals-level-1-eng.pdf#page=188
   * @see https://github.com/samchon/automovie/blob/4a1f3b0dff4de81455e0301ab6e64f818a33db6d/packages/motions/src/sport/internal/ballCourt.ts
   */
  export function chestPass(
    context: IAutoMovieMotionHumanActionContext<IChestPass>,
  ): IAutoMovieMotionHumanPrepared {
    const { prop, at, flightDuration = 0.42, manner } = context.params;
    if (context.carrier !== undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "base",
        axis: "over",
        value: context.carrier.name,
        reason: "the chest pass uses two planted feet throughout the delivery",
        fix: "place the pass on standing footing",
      });
    AutoMovieMotionHumanEntry.base(context, ["standing"]);
    AutoMovieMotionHumanEntry.planted(context);
    AutoMovieMotionHumanEntry.held(context, { prop, axis: "prop" });
    const sphere: IAutoMoviePhysicalShapeSphere = chestPassSphere(context, prop);
    const carrying: readonly AutoMovieHumanSide[] =
      AutoMovieMotionHumanEntry.holding(context, prop);
    const lead: AutoMovieHumanSide = carrying[0]!;
    const hand: IAutoMovieMotionHumanHand.IFrame =
      AutoMovieMotionHumanHandFrame.prepareOfPose(
        context.body,
        lead,
        "palm",
      )(context.entry.pose);
    const axes: ReturnType<typeof AutoMovieEngineGeometry.normalizeSurfaceFrame> =
      AutoMovieEngineGeometry.normalizeSurfaceFrame({
        origin: hand.point,
        forward: hand.forward,
        normal: hand.normal,
      });
    const palm: IAutoMovieQuaternion = AutoMovieEngineMath.quaternionFromBasis(
      axes.y,
      axes.normal,
      axes.x,
    );
    const grip: IAutoMovieQuaternion = AutoMovieMotionHumanFrame.prepareAt(
      context,
      { target: { type: "site", entity: prop, site: "grip" } },
    )(0).rotation;
    const heldGrip: IChestPassGrip = {
      prop,
      side: lead,
      rotation: AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.inverse(palm),
        grip,
      ),
    };
    const phases = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "preparation", length: 0.37, event: false },
        { name: "ready", length: 0, still: true },
        { name: "strokeStart", length: 0.24 },
        { name: "stroke", length: 0.22 },
        { name: "strokeEnd", length: 0.85, still: true },
        { name: "relax", length: 0.34 },
      ],
      manner,
    });
    const base: IAutoMovieMotionHumanPreparedPart =
      AutoMovieMotionHumanBase.entered(context, { phases });
    const crouch: IAutoMovieMotionHumanPreparedPart =
      AutoMovieMotionHumanTrunk.crouch(context, {
        phases,
        start: "start",
        end: "end",
        rise: phases.time("ready"),
        fall: phases.end - phases.time("relax"),
        depth: 0.025 * context.body.measure.stature,
        pitch: 6,
      });
    const crouched: IAutoMovieMotionHumanActionContext =
      AutoMovieMotionHumanAuthoring.over(context, [base, crouch]);
    const arm: number =
      context.body.measure.upperArm + context.body.measure.forearm;
    const arms: IAutoMovieMotionHumanPreparedPart[] = CHEST_PASS_SIDES.map(
      (side: AutoMovieHumanSide): IAutoMovieMotionHumanPreparedPart => {
        const held: boolean = carrying.includes(side);
        if (!held)
          AutoMovieMotionHumanEntry.free(context, { side, axis: "prop" });
        const grip: IChestPassGrip | undefined = held ? heldGrip : undefined;
        return AutoMovieMotionHumanReach.arm(crouched, {
          phases,
          side,
          // Fit the bilateral chest-level push with each elbow outside its palm.
          elbow: { type: "forearmLevel" },
          stages: [
            {
              type: "goal",
              goal: chestPassGoal(side, arm, sphere.radius, "ready", grip),
              start: "ready",
              touch: true,
            },
            {
              type: "goal",
              goal: chestPassGoal(side, arm, sphere.radius, "stroke", grip),
              start: "stroke",
              touch: true,
            },
            {
              type: "goal",
              goal: chestPassGoal(side, arm, sphere.radius, "strokeEnd"),
              start: "strokeEnd",
              end: "relax",
            },
          ],
          back: "end",
          recourse: [],
        });
      },
    );
    const target: IAutoMovieMotionFrameTarget = {
      type: "world",
      transform: { position: at, rotation: PASS_IDENTITY },
    };
    const launch: IAutoMovieMotionHumanPreparedPart =
      AutoMovieMotionHumanCustody.launch(
        AutoMovieMotionHumanAuthoring.over(crouched, arms),
        {
          phases,
          prop,
          sides: carrying,
          time: "stroke",
          aim: {
            type: "target",
            target,
            duration: flightDuration,
            tolerance: 0,
          },
        },
      );
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base,
      parts: [
        crouch,
        ...arms,
        ...CHEST_PASS_SIDES.map(
          (side: AutoMovieHumanSide): IAutoMovieMotionHumanPreparedPart =>
            AutoMovieMotionHumanHand.shape(context, {
              phases,
              side,
              shape: "flat",
              start: carrying.includes(side) ? "stroke" : "start",
            }),
        ),
        AutoMovieMotionHumanLook.at(crouched, {
          phases,
          start: "start",
          end: "end",
          target,
          recruit: "head",
          track: "frozen",
        }),
        launch,
      ],
      decisive: "stroke",
      interrupts: CONTEST_CUTS,
    });
  }

  /** A reception of an anchored sports-ball flight. */
  export type IStageCatch = IStageCatchOneHand | IStageCatchPaired;

  /** A one-hand reception using the ball's catching grip. */
  export interface IStageCatchOneHand {
    /** The earlier playing's anchor, with one launch of `ball`. */
    partner: string;

    /** The portable spherical ball with a one-hand catching grip. */
    ball: string;

    /** The free hand that catches the ball. */
    hand: AutoMovieHumanSide;

    /** Paired hands are specified by their own variant. */
    hands?: never;

    /** Positive seconds after the launch, including any intervening rebound. */
    intercept: number;
  }

  /** A two-palm reception of a launched sphere. */
  export interface IStageCatchPaired
    extends Omit<IStageCatchOneHand, "hand" | "hands"> {
    /** The left and right palms that receive the ball together. */
    hands: readonly ["left", "right"];

    /** The paired reception uses both hands. */
    hand?: never;
  }

  /**
   * Catch a launched sports ball with one hand or two palms.
   *
   * Stand with both feet planted, or play over a placed action that carries
   * the receiver and yields the catching arm and hand.
   *
   * `prepare` falls 0.1 s before the pinned `contact`. The original launch
   * must still carry the ball at `contact`. The hand takes custody there, and
   * `secured` marks the turn of the give that absorbs the incoming motion.
   * At neutral tempo the plan lasts another 1.15 s after contact. A paired
   * catch also marks `reach` and `held`, when the ball settles at the chest.
   * Stand, walk and a new throw or pass can cut in from `secured`.
   *
   * Play it with a `catching` reservation for the ball and the selected hands
   * while the performance lays out the incoming flight.
   *
   * @param context The receiver, launch anchor, ball, hand and flight time.
   * @returns The prepared reception with `contact` decisive and a captured hold per hand.
   * @throws {AutoMovieMotionHumanRefusal} For an unsupported base or grip,
   *   a missing or ambiguous launch, an interception too early to prepare,
   *   or a flight that the selected hand cannot take at that time. A ball
   *   beyond arm reach is a `reach` refusal on `partner`.
   * @see https://github.com/samchon/automovie/blob/4a1f3b0dff4de81455e0301ab6e64f818a33db6d/packages/motions/src/throwing/internal/stageCatch.ts
   */
  export function stageCatch(
    context: IAutoMovieMotionHumanActionContext<IStageCatch>,
  ): IAutoMovieMotionHumanPrepared {
    if (context.params.hands !== undefined) {
      const { phases, base, part }: IAutoMovieMotionHumanIntercept.IPreparedPaired =
        AutoMovieMotionHumanIntercept.preparePaired(context, context.params);
      return AutoMovieMotionHumanAuthoring.prepare(context, {
        phases,
        base,
        parts: [part],
        decisive: "contact",
        family: "catchObject",
        interrupts: PAIRED_CATCH_INTERRUPTS,
        accepts: CATCH_ACCEPTS,
        ...(context.carrier === undefined ? {} : { overlay: true }),
      });
    }
    const { partner, ball, hand, intercept } = context.params;
    const carried: boolean = context.carrier !== undefined;
    if (!carried) {
      AutoMovieMotionHumanEntry.base(context, ["standing"]);
      AutoMovieMotionHumanEntry.planted(context);
    }
    AutoMovieMotionHumanEntry.free(context, { side: hand, axis: "hand" });
    AutoMovieMotionHumanRefusal.Bound.above("intercept", intercept, 0, "s");
    const source: IAutoMovieMotionHumanPlacedAction = context.action(partner);
    const launches: readonly IAutoMovieMotionPropLaunch[] =
      source.motion.launches.filter(({ prop }) => prop === ball);
    const [launch] = launches;
    if (launches.length !== 1 || launch === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "participant",
        axis: "partner",
        value: partner,
        reason: `the anchored action must publish one launch of ${ball}`,
        fix: "name the action that releases the ball",
      });
    const released: number = source.offset + launch.time;
    if (released < source.entryTime || released > source.end)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "partner",
        value: partner,
        reason: "the source playing's release lies outside its placed span",
        fix: "keep the release within the source playing's cut",
      });
    const anticipation: number = 0.1;
    const minimum: number = context.offset - released + anticipation;
    AutoMovieMotionHumanRefusal.Bound.least(
      "intercept",
      intercept,
      minimum,
      "s",
    );
    const prepare: number = intercept - minimum;
    const contact: number = prepare + anticipation;
    const phases = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        {
          name: "approach",
          length: { type: "at", time: prepare },
          event: false,
        },
        { name: "prepare", length: { type: "at", time: contact } },
        { name: "contact", length: 1.15, fixed: true },
      ],
    });
    const base: IAutoMovieMotionHumanPreparedPart =
      AutoMovieMotionHumanBase.entered(context, { phases });
    const supported: IAutoMovieMotionHumanActionContext = carried
      ? context
      : AutoMovieMotionHumanAuthoring.over(context, [base]);
    const closure: number = phases.time("contact");
    const meeting: IAutoMovieMotionHumanIntercept.IIntercept =
      AutoMovieMotionHumanIntercept.solve(supported, {
        prop: ball,
        sides: [hand],
        anchor: partner,
        reachAxis: "partner",
        start: Math.max(0, released - context.offset),
        end: closure,
        time: closure,
      });
    const take: IAutoMovieMotionHumanPreparedPart =
      AutoMovieMotionHumanIntercept.take(supported, {
        phases,
        prop: ball,
        sides: [hand],
        meeting,
        start: "approach",
        time: "contact",
      });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base,
      parts: [take],
      decisive: "contact",
      family: "catchObject",
      interrupts: CATCH_INTERRUPTS,
      accepts: CATCH_ACCEPTS,
      ...(carried ? { overlay: true } : {}),
    });
  }

  /**
   * Test whether the performer holds a portable rigid ball at entry.
   *
   * A ball has one sphere collider. A missing subject, a loose ball, or a
   * held prop of another shape answers false.
   *
   * @param context The occurrence's prop and custody readers.
   * @param ball The ball's prop subject.
   * @returns Whether the performer holds that ball at the action's start.
   */
  export function holdsBall(
    context: IAutoMovieMotionHumanActionContext,
    ball: string,
  ): boolean {
    return AutoMovieMotionHumanFrame.affords(context, {
      prop: ball,
      ball: true,
      time: 0,
    });
  }

  /**
   * Target the front rim arc with a hand during a dunk.
   *
   * The opening's +Z points toward the court. A lone palm meets the front
   * edge. Paired palms meet the edges 45 degrees either side, as on the
   * stock hoop. The performer's left faces the hoop's negative X. The frame
   * follows `rimOpening` at the second the reach samples it.
   *
   * @param hoop The hoop's subject with a `rimOpening` site.
   * @param radius The radius in metres of the circle the hand targets.
   * @param side The hand to place.
   * @param hands The number of hands meeting the rim.
   * @returns The live hand goal for the selected place on the ring.
   * @see https://assets.fiba.basketball/image/upload/documents-corporate-fiba-official-rules-2026-equipment-v1-0.pdf
   */
  export function rimHand(
    hoop: string,
    radius: number,
    side: AutoMovieHumanSide,
    hands: 1 | 2,
  ): IAutoMovieMotionHumanEffectorGoal {
    return {
      effector: { type: "hand", side },
      target: {
        type: "ring",
        of: { type: "site", entity: hoop, site: "rimOpening" },
        radius,
        share: hands === 1 ? 0.25 : side === "left" ? 0.375 : 0.125,
      },
      track: "live",
    };
  }

  /**
   * Raise both palms from a crouch to contest a shot on the entry footing.
   *
   * Use it for the planted finish of a closeout. WABC Level 2 §1.1.1 calls for
   * raising both hands at arrival. The palms rise from `ready` to `stroke`,
   * stay high through `strokeEnd` until `relax`, and return to their entry
   * placement at `end`. With neutral manner the instants are 0.34, 0.89,
   * 1.11 and 1.35 s on the action clock, and the action ends at 1.69 s.
   * Manner scales the moving phases and the held finish.
   *
   * The palm goals follow the displayed shoulders at their keys, with palms
   * facing chest-forward and fingers pointing chest-up. Each goal is 0.10 arm
   * lengths out. At `ready` the palms are 0.34 arm lengths above the shoulders
   * and 0.175 forward, with the elbows hanging below the palms. The held finish
   * is 0.73 above and 0.21 forward. These proportions and the clock are
   * provisional staging values. With `at`, the head looks toward that world
   * point.
   * `stand`, `walk` and `ballSport` can cut in from `relax`. A staged catch
   * can cut in from `stroke`.
   *
   * @param context The entering defender, optional aim point and manner.
   * @returns The contest's prepared motion, decisive at `stroke`.
   * @throws {AutoMovieMotionHumanRefusal} For inadmissible manner or when an
   *   arm cannot fit the palm targets with the entry footing.
   * @see https://assets.fiba.basketball/image/upload/documents-corporate-wabc-coaching-manual-level-2-eng.pdf#page=89
   */
  export function highHandContest(
    context: IAutoMovieMotionHumanActionContext<
      Pick<IAutoMovieMotionHumanBallSport.IParams, "at" | "manner">
    >,
  ): IAutoMovieMotionHumanPrepared {
    const { at, manner } = context.params;
    const phases: IAutoMovieMotionHumanPhases<ContestInstant> =
      AutoMovieMotionHumanPhases.sequence(context, {
        phases: [
          { name: "preparation", length: 0.34, event: false },
          { name: "ready", length: 0, still: true },
          { name: "strokeStart", length: 0.55 },
          { name: "stroke", length: 0.22 },
          { name: "strokeEnd", length: 0.24, still: true },
          { name: "relax", length: 0.34 },
        ],
        manner,
      });
    const base: IAutoMovieMotionHumanPreparedPart =
      AutoMovieMotionHumanBase.entered(context, { phases });
    const crouch: IAutoMovieMotionHumanPreparedPart =
      AutoMovieMotionHumanTrunk.crouch(context, {
        phases,
        start: "start",
        end: "end",
        rise: phases.time("ready"),
        fall: phases.end - phases.time("relax"),
        depth: 0.05 * context.body.measure.stature,
        pitch: 7,
      });
    const crouched: IAutoMovieMotionHumanActionContext =
      AutoMovieMotionHumanAuthoring.over(context, [base, crouch]);
    const arm: number =
      context.body.measure.upperArm + context.body.measure.forearm;
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base,
      parts: [
        crouch,
        ...(["left", "right"] as const).map(
          (side: AutoMovieHumanSide): IAutoMovieMotionHumanPreparedPart =>
            AutoMovieMotionHumanReach.arm(crouched, {
              phases,
              side,
              shape: "flat",
              recourse: [],
              stages: [
                {
                  type: "goal",
                  goal: contestPalm(side, arm, 0.34, 0.175),
                  start: "ready",
                },
                {
                  type: "goal",
                  goal: contestPalm(side, arm, 0.73, 0.21),
                  start: "stroke",
                  end: "relax",
                },
              ],
              back: "end",
            }),
        ),
        ...(at === undefined
          ? []
          : [
              {
                ...AutoMovieMotionHumanLook.at(crouched, {
                  phases,
                  start: "start",
                  end: "end",
                  target: {
                    type: "world",
                    transform: {
                      position: at,
                      rotation: AutoMovieEngineQuaternion.identity(),
                    },
                  },
                  recruit: "head",
                  track: "frozen",
                }),
                events: [],
              },
            ]),
      ],
      decisive: "stroke",
      interrupts: CONTEST_CUTS,
    });
  }
}

/** A catch can enter as a gesture or look ends during the approach. */
const CATCH_ACCEPTS: IAutoMovieMotionHumanPrepared["accepts"] =
  AutoMovieMotionHumanCut.table({
    rows: [
      { target: "gesture", window: "anytime", blend: "quick" },
      { target: "look", window: "anytime", blend: "quick" },
    ],
  });

/** Continue with the ball once the incoming motion has been absorbed. */
const CATCH_INTERRUPTS: IAutoMovieMotionHumanPrepared["interrupts"] =
  catchInterrupts();

/** Keep the paired reception's 0.2 s pass and throw cuts. */
const PAIRED_CATCH_INTERRUPTS: IAutoMovieMotionHumanPrepared["interrupts"] =
  catchInterrupts(0.2);

function catchInterrupts(
  blend?: number,
): IAutoMovieMotionHumanPrepared["interrupts"] {
  const transition: { blend?: number } = blend === undefined ? {} : { blend };
  return AutoMovieMotionHumanCut.table({
    rows: [
      { target: "ballSport", window: { start: "secured", end: 1 }, ...transition },
      { target: "throwObject", window: { start: "secured", end: 1 }, ...transition },
      {
        target: "stand",
        window: { start: "secured", end: 1 },
        blend: "deliberate",
      },
      {
        target: "walk",
        window: { start: "secured", end: 1 },
        blend: "deliberate",
      },
    ],
  });
}

/** The two arms of a chest pass, including the free support arm. */
const CHEST_PASS_SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/** Pose keys from the planted chest row in `ballCourtHand.ts` at 4a1f3b0d. */
const CHEST_PASS_KEYS = {
  ready: { height: -0.2, forward: 0.31, spread: 0 },
  stroke: { height: -0.25, forward: 0.76, spread: 0 },
  strokeEnd: { height: -0.25, forward: 0.84, spread: 0.06 },
};

/** The heading axes at the displayed shoulders' midpoint. */
const CHEST_PASS_FRAME: IAutoMovieMotionFrameTarget = {
  type: "between",
  a: { type: "place", name: "shoulder", side: "left" },
  b: { type: "place", name: "shoulder", side: "right" },
  axes: "root",
};

/** The neutral facing of the aim and ball-centre frames. */
const PASS_IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/** Admit a held sphere whose centre is also a named reach effector. */
function chestPassSphere(
  context: IAutoMovieMotionHumanActionContext,
  subject: string,
): IAutoMoviePhysicalShapeSphere {
  if (
    !AutoMovieMotionHumanFrame.affords(context, {
      prop: subject,
      ball: true,
      sites: ["grip"],
      time: 0,
    })
  )
    throw unsuitablePassBall(subject);
  const { prop } = context.prop(subject);
  const sphere = prop.shapes?.[0];
  const centre = prop.affordances?.find(({ id }) => id === "grip")?.frame
    .translation;
  if (
    sphere?.kind !== "sphere" ||
    centre === undefined ||
    prop.body?.drag !== undefined ||
    centre.x !== sphere.transform.position.x ||
    centre.y !== sphere.transform.position.y ||
    centre.z !== sphere.transform.position.z
  )
    throw unsuitablePassBall(subject);
  return sphere;
}

/** Explain which ball the chest pass can deliver. */
function unsuitablePassBall(subject: string): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "affordance",
    axis: "prop",
    value: subject,
    reason: "the chest pass needs a held, drag-free sphere gripped at its centre",
    fix: "take hold of a sports ball with a grip site at its collider centre",
  });
}

/** Place the ball's centre or a palm on the selected shoulder-relative key. */
function chestPassGoal(
  side: AutoMovieHumanSide,
  arm: number,
  radius: number,
  key: keyof typeof CHEST_PASS_KEYS,
  grip?: IChestPassGrip,
): IAutoMovieMotionHumanEffectorGoal {
  const { height, forward, spread } = CHEST_PASS_KEYS[key];
  const sign: number = side === "left" ? 1 : -1;
  const palm: IAutoMovieQuaternion = chestPassPalm(grip?.side ?? side, key);
  return {
    effector:
      grip === undefined
        ? { type: "hand", side }
        : { type: "held", prop: grip.prop, site: "grip" },
    target: {
      type: "offset",
      of: CHEST_PASS_FRAME,
      transform: {
        position: {
          x: grip === undefined ? sign * (radius + spread * arm) : 0,
          y: height * arm,
          z: forward * arm,
        },
        rotation:
          grip === undefined
            ? palm
            : AutoMovieEngineQuaternion.multiply(palm, grip.rotation),
      },
    },
    track: "live",
  };
}

/** A shared grip attitude expressed in the lead hand's entered palm axes. */
interface IChestPassGrip {
  prop: string;
  side: AutoMovieHumanSide;
  rotation: IAutoMovieQuaternion;
}

/** Keep the palm side-on through release and turn it in the follow-through. */
function chestPassPalm(
  side: AutoMovieHumanSide,
  key: keyof typeof CHEST_PASS_KEYS,
): IAutoMovieQuaternion {
  const sign: number = side === "left" ? 1 : -1;
  // The palm targets sit on the ball's lateral tangent plane through stroke.
  return key !== "strokeEnd"
    ? { x: 0, y: 0, z: sign * Math.SQRT1_2, w: Math.SQRT1_2 }
    : { x: 0.5, y: 0, z: sign * 0.5, w: Math.SQRT1_2 };
}

/** The planned phases of a planted high-hand contest. */
type ContestInstant =
  | "start"
  | "preparation"
  | "ready"
  | "strokeStart"
  | "stroke"
  | "strokeEnd"
  | "relax"
  | "end";

/** A half turn about the Y–Z bisector maps palm +Y forward and finger +Z up. */
const CONTEST_PALM: IAutoMovieQuaternion = {
  x: 0,
  y: Math.SQRT1_2,
  z: Math.SQRT1_2,
  w: 0,
};

/** The outgoing cuts of the contest. */
const CONTEST_CUTS: IAutoMovieMotionHumanPrepared["interrupts"] =
  AutoMovieMotionHumanCut.table({
    rows: [
      { target: "stand", window: "fromRelax", blend: "smooth" },
      { target: "ballSport", window: "fromRelax", blend: "smooth" },
      { target: "walk", window: "fromRelax", blend: "smooth" },
      { target: "stageCatch", window: "fromStroke", blend: "smooth" },
    ],
  });

/** Set a palm just outside, above and ahead of its own shoulder. */
function contestPalm(
  side: AutoMovieHumanSide,
  arm: number,
  height: number,
  forward: number,
): IAutoMovieMotionHumanEffectorGoal {
  return {
    effector: { type: "hand", side },
    target: {
      type: "offset",
      of: { type: "place", name: "shoulder", side },
      transform: {
        position: {
          x: (side === "left" ? 0.1 : -0.1) * arm,
          y: height * arm,
          z: forward * arm,
        },
        rotation: CONTEST_PALM,
      },
    },
    track: "live",
  };
}
