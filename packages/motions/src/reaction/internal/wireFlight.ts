import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanActionKey,
  IAutoMovieMotionClock,
  IAutoMovieMotionClockInstant,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanJoints,
  IAutoMovieMotionHumanLean,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanWireFlight,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanSupportFrame } from "../../carrier/internal/HumanSupportFrame";
import { composeMotionHumanAction } from "../../compose/internal/composeMotionHumanAction";
import { humanBaseStill } from "../../compose/internal/humanBaseStill";
import { humanJointsAdd } from "../../compose/internal/humanJointsAdd";
import { humanTrunkPoseTilt } from "../../compose/internal/humanTrunkPoseTilt";
import { motionClock } from "../../internal/phase-clock/motionClock";
import { placeHumanRoot } from "../../compose/internal/placeHumanRoot";
import { STAND_DROP } from "../../compose/locomotion/STAND_DROP";
import { STAND_TOE_OUT } from "../../internal/foot-support/STAND_TOE_OUT";
import { prepareStandRoot } from "../../compose/locomotion/prepareStandRoot";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanFootRotation } from "../../posture/internal/HumanFootRotation";
import { prepareHumanFrameLocal } from "../../posture/internal/prepareHumanFrameLocal";
import { prepareHumanFramePoint } from "../../posture/internal/prepareHumanFramePoint";
import { ReactionFeet } from "./ReactionFeet";
import { prepareWireFlightRoute } from "./prepareWireFlightRoute";
import { wireFlightRoute } from "./wireFlightRoute";
import { wireFlightTouches } from "./wireFlightTouches";
import { wrapReactionDegrees } from "./wrapReactionDegrees";

/*
 * A wire flight along an authored route (`IAutoMovieMotionHumanWireFlight`).
 * The root moves along the route from the entry root through the waypoints to
 * the end by arc length on one minimum-jerk profile (Flash and Hogan 1985), so
 * it starts and ends at rest. Feet planted at the entry stay planted over
 * `LIFT`, a heel rising about its ball once its leg has straightened under the
 * rising body; an entry already in the air plants nothing. The shape blends in
 * over the first quarter of the flight and out over the last, from and back
 * to the quiet stance's joints (`stand.relaxed`). The heading turns the body's
 * front-back line onto the horizontal travel by the shorter turn (a travel
 * behind is flown backward), once the feet have left the floor, by the end of
 * the first quarter.
 *
 * An end at the quiet standing height over the level floor (`stand.root`) is a
 * landing: the route arrives a `LIFT` share early and both feet stand planted
 * on the floor to the end (`ReactionFeet.land`). Any other end is in the air
 * and declares no support, so the next grounded action is refused rather than
 * dropping the body onto an invented floor. No gravity is checked: the flight
 * is staged on wires, and its hover and air steps create no world geometry.
 */
export namespace wireFlight {
  /*
   * The action's name.
   */
  export const name: AutoMovieMotionHumanActionKey = "wireFlight";

  /*
   * Cancel table: none; a flight runs to its end.
   */
  export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] = {};

  /*
   * A flight's route: its points, their running lengths and its heading.
   */
  export interface IPath {
    /*
     * The start, the waypoints and the end.
     */
    points: IAutoMovieVector3[];

    /*
     * Each point's distance along the route, metres.
     */
    lengths: number[];

    /*
     * The route's whole length, metres; zero for a hover.
     */
    total: number;

    /*
     * The start-to-end displacement, metres.
     */
    travel: IAutoMovieVector3;

    /*
     * The heading along the level travel, the entry's when it rises straight,
     * degrees.
     */
    heading: number;

    /*
     * The point at a distance along the route, world metres.
     */
    at(distance: number): IAutoMovieVector3;
  }

  /*
   * Admit a wire flight's route from the entry through its waypoints to its
   * end.
   * Parameter seconds: The flight's seconds.
   * Parameter entry: The entry posture: its root and heading.
   * Parameter via: The waypoints.
   * Parameter to: The end.
   * Parameter route: How the root travels between the points.
   * Parameter hold: Whether the flight hovers in place.
   * Returns: The route.
   * When the flight takes no time, a hover moves, or a travel has no length.
   */
  export function path(
    seconds: number,
    entry: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw">,
    via: readonly IAutoMovieVector3[],
    to: IAutoMovieVector3,
    route: IAutoMovieMotionHumanWireFlight.Route = "polyline",
    hold: boolean = false,
  ): IPath {
    if (seconds <= 0)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "duration",
        value: seconds,
        feasible: {
          kind: "range",
          unit: "s",
          minimum: 0,
          maximum: null,
        },
        reason: "a flight takes a positive time",
        fix: "give a positive flight time",
      });
    const points: IAutoMovieVector3[] = [entry.root, ...via, to];
    const travel: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      to,
      entry.root,
    );
    if (hold) {
      if (via.length > 0 || AutoMovieEngineVector3.length(travel) > 0)
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: "to",
          value: to,
          reason: "a hover holds the root where the flight starts",
          fix: "give the start as `to` with no waypoints, or omit `hold` to travel",
        });
      return {
        points,
        lengths: points.map((): number => 0),
        total: 0,
        travel,
        heading: entry.yaw,
        at: (): IAutoMovieVector3 => entry.root,
      };
    }
    const sampled: wireFlightRoute.IRoute = prepareWireFlightRoute(
      points,
      route,
    );
    if (sampled.total <= 1e-6)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "to",
        value: "the start",
        feasible: {
          kind: "alternatives",
          values: ["a point away from the start", "hold: true"],
        },
        reason: "a flight route has a length",
        fix: "give an end or a waypoint away from where the body stands, or set `hold` to hover in place",
      });
    return {
      points,
      lengths: sampled.lengths,
      total: sampled.total,
      travel,
      heading:
        Math.hypot(travel.x, travel.z) > 1e-6
          ? (Math.atan2(travel.x, travel.z) * 180) / Math.PI
          : entry.yaw,
      at: sampled.at,
    };
  }

  /*
   * Plan a wire flight.
   * Parameter context: The action's context.
   * Returns: The plan.
   * On `duration` when not positive, on `to` when a travel has no length or a
   * hover moves, on `hold` from a planted entry and on a step outside its
   * flight or overlapping another.
   */
  export function plan(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanWireFlight.IParams>,
  ): IAutoMovieMotionHumanActionPlan {
    const params: IAutoMovieMotionHumanWireFlight.IParams = context.params;
    const seconds: number = params.duration;
    const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
    const hover: boolean = params.hold === true;
    const route: IPath = path(
      seconds,
      entry,
      params.via ?? [],
      params.to,
      params.route ?? "polyline",
      hover,
    );
    // Both feet planted is the floor the wire lifts the body from. An entry
    // already in the air has no support to keep.
    const grounded: boolean =
      context.entry.feet.left.planted && context.entry.feet.right.planted;
    if (hover && grounded)
      throw new AutoMovieMotionHumanRefusal({
        kind: "base",
        axis: "base",
        value: "planted feet",
        reason: "a hover holds a body that is already in the air",
        fix: "fly up with a travelling wireFlight first, then hover",
      });
    // The body's front-back line is laid on the travel by the shorter turn:
    // a travel behind the body is flown backward, facing as it stood, as a
    // performer yanked back on a wire is, never turned about on the spot. A
    // lift whose end lies a few centimetres behind the stance's root (the
    // stand holds its root ahead of the feet) is thus no half turn.
    const facing: number = wrapReactionDegrees(route.heading - entry.yaw);
    const turn: number =
      Math.abs(facing) > 90 ? wrapReactionDegrees(facing - 180) : facing;
    const endYaw: number = entry.yaw + turn;
    const shape: IShape = SHAPES[params.shape ?? "hover"];
    // The quiet stance the flight leaves and lands in: the column upright
    // and the arms hanging relaxed, digits clear of the thighs
    // (`stand.relaxed`). The shape's authored angles are blended toward from
    // it, so a bone the shape does not name keeps its hanging angle.
    const quiet: IAutoMovieMotionHumanPosture["joints"] = {
      ...context.body.relaxed,
      ...context.body.upright.joints,
    };

    // An end within the stance's own drop of the quiet standing height over
    // the level floor is a landing on that floor; any other end stays in the
    // air.
    const floor: Record<
      AutoMovieHumanSide,
      IAutoMovieMotionHumanFoot.IPlacement
    > = floorFeet(context.body, params.to, endYaw);
    const standing: number = prepareStandRoot(context.body)(
      { left: floor.left.ankle, right: floor.right.ankle },
      endYaw,
    ).y;
    const lands: boolean =
      !hover && Math.abs(params.to.y - standing) <= STAND_DROP;
    // The feet stay planted while the wire takes the weight (`LIFT`), the
    // heels rising as the body rises past the straightened legs, then leave
    // the floor. A landing arrives at rest a `LIFT` share early so the
    // landed feet stand under a still root.
    const release: number = grounded ? LIFT * seconds : 0;
    const arrival: number = lands ? (1 - LIFT) * seconds : seconds;
    // A step's leg is free only once the held feet have faded out and until
    // the landed feet fade in.
    const steps: readonly IStep[] = admitSteps(
      params.steps ?? [],
      seconds,
      grounded ? release + ReactionFeet.FADE : 0,
      lands ? arrival - ReactionFeet.FADE : seconds,
    );
    const jerk: AutoMovieEngineMotionSampling.IMinimumJerk =
      AutoMovieEngineMotionSampling.prepareMinimumJerk();
    const local: ReturnType<typeof prepareHumanFrameLocal> =
      prepareHumanFrameLocal({ origin: { x: 0, y: 0, z: 0 }, yaw: entry.yaw });

    // The arc length gone at a second, on one minimum-jerk profile to the
    // arrival.
    function gone(t: number): number {
      return (
        route.total *
        jerk.share(Math.min(t, arrival) / arrival)
      );
    }
    // The root at a second: the route, lifted by any air step.
    const lift: (t: number) => number = prepareRise(steps, jerk.share);
    function root(t: number): IAutoMovieVector3 {
      const point: IAutoMovieVector3 = route.at(gone(t));
      return { ...point, y: point.y + lift(t) };
    }
    // The shape's weight: in over the first quarter, out over the last.
    function weight(t: number): number {
      const u: number = t / seconds;
      return u < 0.25
        ? jerk.profile(u / 0.25).s
        : u > 0.75
          ? jerk.profile((1 - u) / 0.25).s
          : 1;
    }
    const stepping: readonly AutoMovieHumanoidBone[] = steps.flatMap(
      (step: IStep): readonly AutoMovieHumanoidBone[] => LEGS[step.side],
    );
    const bones: readonly AutoMovieHumanoidBone[] = [
      ...(Object.keys(shape.joints) as AutoMovieHumanoidBone[]),
      ...stepping,
    ].filter(
      (
        value: AutoMovieHumanoidBone,
        at: number,
        list: readonly AutoMovieHumanoidBone[],
      ): boolean => list.indexOf(value) === at,
    );
    // Each bone's quiet angle, the shape's goal for it and the straightening
    // of its stepping leg.
    const rows: IRow[] = bones.map(
      (bone: AutoMovieHumanoidBone): IRow => {
        const from: readonly [number, number, number] = quiet[
          bone as keyof IAutoMovieMotionHumanPosture["joints"]
        ] ?? [0, 0, 0];
        return {
          bone,
          from,
          delta: angularDelta(from,
            shape.joints[bone as keyof IAutoMovieMotionHumanJoints.Angles] ??
            from,
          ),
          side: bone === LEGS.left[0] || bone === LEGS.left[1]
            ? "left"
            : bone === LEGS.right[0] || bone === LEGS.right[1]
              ? "right"
              : undefined,
        };
      },
    );
    const extend: Record<AutoMovieHumanSide, (t: number) => number> = {
      left: prepareExtension(steps, "left", jerk.share),
      right: prepareExtension(steps, "right", jerk.share),
    };
    const onset: number = 0.25 * seconds - release;

    const clock: IAutoMovieMotionClock = motionClock(
      seconds,
      [
        { name: "takeoff", time: 0 },
        { name: "release", time: release },
        ...steps.flatMap(
          (step: IStep, k: number): IAutoMovieMotionClockInstant[] => [
            { name: `step${k + 1}`, time: step.begin },
            { name: `step${k + 1}End`, time: step.end },
          ],
        ),
        ...(lands ? [{ name: "land", time: arrival }] : []),
        { name: "arrive", time: seconds },
      ].sort(
        (
          a: IAutoMovieMotionClockInstant,
          b: IAutoMovieMotionClockInstant,
        ): number => a.time - b.time,
      ),
    );

    const composed: IAutoMovieMotionHumanActionPlan = composeMotionHumanAction({
      base: humanBaseStill(
        seconds,
        {
          root: entry.root,
          yaw: entry.yaw,
          pitch: 0,
          roll: 0,
          joints: quiet,
          limbs: {},
        },
        [],
      ),
      clock,
      primitives: [
        {
          channels: ["root"],
          reads: ["root"],
          start: 0,
          end: seconds,
          write: (
            posture: IAutoMovieMotionHumanPosture,
            t: number,
            _before?: IAutoMovieMotionHumanPrimitive.Reader,
          ): IAutoMovieMotionHumanPosture => {
            const offset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
              root(t),
              entry.root,
            );
            return placeHumanRoot(posture, {
              point: {
                ...local(offset),
                y: offset.y,
              },
              // The planted feet hold the heading until they leave the
              // floor (`release`): a turn under planted feet would twist
              // the hips past their range. Released, the body turns by
              // the end of the flight's first quarter.
              yaw: turn * jerk.share((t - release) / onset),
            });
          },
        },
        humanTrunkPoseTilt({
          start: 0,
          end: seconds,
          angles: (t: number): IAutoMovieMotionHumanLean.IAngles => ({
            pitch: shape.pitch * weight(t),
            roll: 0,
          }),
        }),
        humanJointsAdd({
          channels: ["head", "leftLeg", "rightLeg", "leftArm", "rightArm"],
          start: 0,
          end: seconds,
          delta: (t: number): IAutoMovieMotionHumanJoints.Angles => {
            // The part of the way from the quiet angle to the shape's, and a
            // stepping leg straightened under the body toward its push.
            const w: number = weight(t);
            const out: IAutoMovieMotionHumanJoints.Angles = {};
            const extension: Record<AutoMovieHumanSide, number> = {
              left: extend.left(t),
              right: extend.right(t),
            };
            for (const { bone, from, delta, side } of rows) {
              const e: number = side === undefined ? 0 : extension[side];
              out[bone as keyof IAutoMovieMotionHumanJoints.Angles] = [
                (from[0] + delta[0] * w) * (1 - e) - from[0],
                (from[1] + delta[1] * w) * (1 - e) - from[1],
                (from[2] + delta[2] * w) * (1 - e) - from[2],
              ];
            }
            return out;
          },
        }),
      ],
    });
    // Only real floor contact is declared: the entry's planted feet until
    // `release`, on what they stood on, and the landed feet on the floor
    // from the arrival.
    const knee: number = 0.5 * context.body.measure.hipHeight;
    const lifted: IAutoMovieMotionHumanActionPlan = grounded
      ? ReactionFeet.hold(
          {
            ...composed,
            contacts: [
              ...composed.contacts,
              ...FEET.map(
                (
                  part: IAutoMovieMotionHumanContactWindow["part"],
                ): IAutoMovieMotionHumanContactWindow => ({
                  part,
                  kind: "plant",
                  start: 0,
                  end: LIFT,
                  support: HumanSupportFrame.contact(context, part),
                }),
              ),
            ],
            physicalWindow: null,
          },
          context.entry,
          context.body,
          release,
          knee,
          true,
        )
      : { ...composed, physicalWindow: null };
    const held: IAutoMovieMotionHumanActionPlan = lands
      ? ReactionFeet.land(
          {
            ...lifted,
            contacts: [
              ...lifted.contacts,
              ...FEET.map(
                (
                  part: IAutoMovieMotionHumanContactWindow["part"],
                ): IAutoMovieMotionHumanContactWindow => ({
                  part,
                  kind: "plant",
                  start: arrival / seconds,
                  end: 1,
                  support: { kind: "ground" },
                }),
              ),
            ],
          },
          context.body,
          floor,
          arrival,
          knee,
          endYaw,
        )
      : lifted;
    const touches: readonly IAutoMovieMotionHumanWireFlight.ITouch[] =
      params.touches ?? [];
    if (touches.length === 0) return held;
    // Each touch: the hand or the foot meets its surface around its share
    // (`wireFlightTouches`).
    return wireFlightTouches.apply(context, held, seconds, root, touches);
  }

  /*
   * The share of the flight the feet stay planted for while the wire takes the
   * weight, and the share a landing stands at the end: authored; a foot whose
   * leg straightens before it raises its heel.
   */
  export const LIFT: number = 0.08;

  /*
   * One step on air's seconds: the root rises over its first quarter and
   * eases back over the rest (provisional stage timing).
   */
  export const AIR_STEP: number = 0.4;

  /*
   * How long a touch comes in before its share and goes out after, seconds
   * (`wireFlightTouches.TOUCH`).
   */
  export const TOUCH: number = wireFlightTouches.TOUCH;

  /*
   * The shoulder's height on a standing body, in statures
   * (`wireFlightTouches.SHOULDER`).
   */
  export const SHOULDER: number = wireFlightTouches.SHOULDER;

  /*
   * The ankle's height above the sole, in statures (`wireFlightTouches.ANKLE`).
   */
  export const ANKLE: number = wireFlightTouches.ANKLE;

  /*
   * How far the wrist stands off a surface the palm lies on, metres
   * (`wireFlightTouches.PALM`).
   */
  export const PALM: number = wireFlightTouches.PALM;

  /*
   * One flight shape: the body's pitch and joint angles, degrees (provisional
   * stage readings).
   */
  interface IShape {
    /*
     * Whole-body pitch, degrees; positive face down.
     */
    pitch: number;
    /*
     * Clinical angle triples by bone, degrees.
     */
    joints: IAutoMovieMotionHumanJoints.Angles;
  }

  /*
   * One admitted step on air, on the action's clock.
   */
  interface IStep {
    /*
     * The stepping leg's side.
     */
    side: AutoMovieHumanSide;

    /*
     * Seconds the foot meets its virtual support.
     */
    begin: number;

    /*
     * Seconds the lift has eased back.
     */
    end: number;

    /*
     * The root's rise, metres.
     */
    rise: number;
  }

  /*
   * Place the steps on the clock. Each leg straightens over a quarter step
   * before its push, so that lead lies after `from`, every step ends by
   * `until` and no two overlap.
   */
  function admitSteps(
    steps: readonly IAutoMovieMotionHumanWireFlight.IAirStep[],
    seconds: number,
    from: number,
    until: number,
  ): IStep[] {
    const out: IStep[] = [];
    let free: number = from;
    for (let k: number = 0; k < steps.length; ++k) {
      const step: IAutoMovieMotionHumanWireFlight.IAirStep = steps[k]!;
      const begin: number = step.ratio * seconds;
      const end: number = begin + AIR_STEP;
      if (
        step.ratio <= 0 ||
        step.ratio >= 1 ||
        step.rise <= 0 ||
        begin - AIR_STEP / 4 < free ||
        end > until
      )
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: "steps",
          value: k,
          reason: `air step ${k + 1} needs a positive rise and its ${AIR_STEP} s inside the flight, after the release and the previous step and before the arrival`,
          fix: "move the step's share, lower its count or lengthen the flight",
        });
      out.push({
        side: step.foot === "leftFoot" ? "left" : "right",
        begin,
        end,
        rise: step.rise,
      });
      free = end;
    }
    return out;
  }

  /*
   * The root's lift above the route at a second: each step rises over its
   * first quarter and eases back over the rest, both on minimum-jerk shares,
   * so the route's velocity is continuous at each step's ends.
   */
  function prepareRise(
    steps: readonly IStep[],
    share: (u: number) => number,
  ): (t: number) => number {
    const spans: number[] = steps.map(
      (step: IStep): number => step.end - step.begin,
    );
    return (t: number): number => {
      let lift: number = 0;
      for (let k: number = 0; k < steps.length; ++k) {
        const step: IStep = steps[k]!;
        const u: number = (t - step.begin) / spans[k]!;
        if (u <= 0 || u >= 1) continue;
        lift +=
          u < 0.25
            ? step.rise *
              share(u / 0.25)
            : step.rise *
              (1 -
                share((u - 0.25) / 0.75));
      }
      return lift;
    };
  }

  /*
   * Prepare how far a stepping leg is straightened at a second: in over the
   * quarter step before its push, held to the root's peak and folded back over
   * the next quarter.
   */
  function prepareExtension(
    steps: readonly IStep[],
    side: AutoMovieHumanSide,
    share: (u: number) => number,
  ): (t: number) => number {
    // The steps of this leg.
    const own: IStep[] = steps.filter(
      (step: IStep): boolean => step.side === side,
    );
    const spans: number[] = own.map(
      (step: IStep): number => step.end - step.begin,
    );
    return (t: number): number => {
      let most: number = 0;
      for (let k: number = 0; k < own.length; ++k) {
        const step: IStep = own[k]!;
        const u: number = (t - step.begin) / spans[k]!;
        const weight: number =
          u <= -0.25 || u >= 0.5
            ? 0
            : u < 0
              ? share((u + 0.25) / 0.25)
              : u <= 0.25
                ? 1
                : 1 - share((u - 0.25) / 0.25);
        most = Math.max(most, weight);
      }
      return most;
    };
  }

  /*
   * The bones of each side's leg, upper then lower.
   */
  const LEGS: Readonly<
    Record<AutoMovieHumanSide, readonly [AutoMovieHumanoidBone, AutoMovieHumanoidBone]>
  > = {
    left: ["leftUpperLeg", "leftLowerLeg"],
    right: ["rightUpperLeg", "rightLowerLeg"],
  };

  /*
   * One bone's quiet angle, the shape's goal for it and its stepping leg's
   * straightening by a second.
   */
  interface IRow {
    bone: AutoMovieHumanoidBone;
    from: readonly [number, number, number];
    delta: readonly [number, number, number];
    side: AutoMovieHumanSide | undefined;
  }

  function angularDelta(
    from: IRow["from"],
    to: IRow["from"],
  ): IRow["delta"] {
    return [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
  }

  /*
   * Both feet flat on the level floor under a root, on the quiet stance's
   * rest placements and toe-out.
   */
  function floorFeet(
    body: IAutoMovieMotionHumanBody,
    root: IAutoMovieVector3,
    yaw: number,
  ): Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement> {
    const point: ReturnType<typeof prepareHumanFramePoint> =
      prepareHumanFramePoint({ origin: { x: root.x, y: 0, z: root.z }, yaw });
    function foot(
      rest: IAutoMovieVector3,
      toeOut: number,
    ): IAutoMovieMotionHumanFoot.IPlacement {
      return {
        ankle: point(rest),
        rotation: HumanFootRotation(yaw + toeOut, 0),
      };
    }
    return {
      left: foot(body.rest[AutoMovieEngineBoneIndex.leftFoot]!, STAND_TOE_OUT),
      right: foot(
        body.rest[AutoMovieEngineBoneIndex.rightFoot]!,
        -STAND_TOE_OUT,
      ),
    };
  }

  /*
   * The two feet's contact parts.
   */
  const FEET: readonly IAutoMovieMotionHumanContactWindow["part"][] = [
    "leftFoot",
    "rightFoot",
  ];

  /*
   * The flight shapes (provisional stage readings).
   */
  const SHAPES: Readonly<
    Record<IAutoMovieMotionHumanWireFlight.Shape, IShape>
  > = {
    superman: {
      pitch: 85,
      joints: {
        neck: [-40, 0, 0],
        leftUpperArm: [170, 10, 0],
        rightUpperArm: [60, 10, 0],
        rightLowerArm: [90, 0, 0],
      },
    },
    hover: {
      pitch: 0,
      joints: { leftUpperArm: [10, 20, 0], rightUpperArm: [10, 20, 0] },
    },
    seated: {
      pitch: -10,
      joints: {
        leftUpperLeg: [90, 5, 0],
        rightUpperLeg: [90, 5, 0],
        leftLowerLeg: [90, 0, 0],
        rightLowerLeg: [90, 0, 0],
        leftUpperArm: [30, 10, 0],
        rightUpperArm: [30, 10, 0],
        leftLowerArm: [60, 0, 0],
        rightLowerArm: [60, 0, 0],
      },
    },
    limp: {
      pitch: 0,
      joints: {
        neck: [25, 0, 0],
        leftUpperArm: [5, 20, 0],
        rightUpperArm: [5, 20, 0],
        leftLowerArm: [15, 0, 0],
        rightLowerArm: [15, 0, 0],
        leftUpperLeg: [3, 3, 0],
        rightUpperLeg: [3, 3, 0],
        leftLowerLeg: [15, 0, 0],
        rightLowerLeg: [15, 0, 0],
      },
    },
    stride: {
      pitch: 10,
      joints: {
        leftUpperLeg: [60, 5, 0],
        rightUpperLeg: [-20, 5, 0],
        leftLowerLeg: [70, 0, 0],
        rightLowerLeg: [40, 0, 0],
        leftUpperArm: [-30, 10, 0],
        rightUpperArm: [50, 10, 0],
        leftLowerArm: [60, 0, 0],
        rightLowerArm: [60, 0, 0],
      },
    },
  };
}
