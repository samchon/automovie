import {
  AutoMovieEnginePhysics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanActionName,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanBallSport,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlaced,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanTouchEffector,
  IAutoMovieMotionManner,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { composeMotionHumanAction } from "../../compose/internal/composeMotionHumanAction";
import { humanArmPlannedTogether } from "../../compose/internal/humanArmPlannedTogether";
import { humanBasePlants } from "../../compose/internal/humanBasePlants";
import { humanBaseStill } from "../../compose/internal/humanBaseStill";
import { humanPlacedArm } from "../../compose/internal/humanPlacedArm";
import { humanTrunkPoseCrouch } from "../../internal/trunk-pose/humanTrunkPoseCrouch";
import { humanTrunkPoseSway } from "../../internal/trunk-pose/humanTrunkPoseSway";
import { motionManner } from "../../compose/internal/motionManner";
import { prepareHumanArmAnglesAngles } from "../../compose/internal/prepareHumanArmAnglesAngles";
import { prepareHumanPlacedGrid } from "../../compose/internal/prepareHumanPlacedGrid";
import { prepareHumanPlacedJoint } from "../../compose/internal/prepareHumanPlacedJoint";
import { prepareHumanPlacedShoulders } from "../../compose/internal/prepareHumanPlacedShoulders";
import { prepareHumanTouchEffectorLocal } from "../../internal/touch-placement/prepareHumanTouchEffectorLocal";
import { prepareHumanTrunkPosePivot } from "../../compose/internal/prepareHumanTrunkPosePivot";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanFramePoint } from "../../posture/internal/prepareHumanFramePoint";
import { AutoMovieMotionHumanCourt } from "../AutoMovieMotionHumanCourt";
import { BALL_SPORT_INTERRUPTS } from "./BALL_SPORT_INTERRUPTS";
import { ballCourt } from "../../internal/court-ball/ballCourt";
import { courtStroke } from "../../internal/racket-stroke/courtStroke";
import { throwInRelease } from "./throwInRelease";

/*
 * Team ball skills. The original stationary dribble, volleyball dig and set,
 * and football throw-in retain their implied-ball poses. With a held prop the
 * throw-in releases it through `at` at the specified elevation. Performance
 * reads the actual held frame at release. Basketball dribble release, chest
 * pass, bounce pass and set shot, and the grounded handball throw use
 * `ballCourt`. It publishes the spherical collision shape and keeps one prop
 * through release and flight. A planted basketball contest raises and waves
 * both hands and plants the body: it cannot ride a walk or run, so it follows a
 * run cut by `until` or a stand. The volleyball serve, spike, block, receive
 * and set use `courtStroke`.
 *
 * - Dribble: the knees give a twentieth of the stature (provisional), the palm
 *   faces down at the hand's side ahead of the hip, pushes down a quarter of
 *   the arm and rises again `count` times at 2 bounces a second (provisional).
 * - Dig: in a crouch, both arms reach from the displayed shoulders, nearly
 *   straight, to a platform pointing 40 degrees below the horizontal, the palms
 *   together; the platform lifts 10 degrees at the contact.
 * - Set: in a crouch, both hands stand above the forehead, palms up and forward;
 *   at the contact the legs extend and the hands rise overhead.
 * - Ready: volleyball's ready stance, held `hold` seconds through `strokeEnd`
 *   with no stroke: in the dribble's crouch, each open hand before the waist
 *   in front of its shoulder, the palms facing each other and the forearms
 *   forward; no hand grips.
 * - Throw-in: both feet stay on the ground (the Laws of the Game), both hands are
 *   drawn behind the head while the trunk arches back about the hips, and they
 *   come over the head and forward as the trunk flexes, along a line rising at
 *   30 degrees, the distance-best release angle (Linthorne and Everett 2006),
 *   to where it meets the arms' reach about the flexed shoulders.
 *
 * The original implied skills share a ready position, stroke and return. The
 * court and volleyball families define their own phase durations and use the
 * same action clock and composing primitives.
 */
export namespace ballSport {
  /*
   * The action's name.
   */
  export const name: AutoMovieMotionHumanActionName = "ballSport";

  /*
   * Cancel table. A staged catch may cut in from the stroke, once the ball has
   * left the hands: a dribbler gathers the rebound, a passer takes the return.
   */
  export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] =
    BALL_SPORT_INTERRUPTS;

  /*
   * Dribble bounces per second (provisional).
   */
  export const BOUNCES: number = 2;

  /*
   * How far behind the head's joint the throw-in's hands are drawn, arm lengths
   * (provisional).
   */
  export const BEHIND: number = 0.15;

  /*
   * The throw-in's backward arch of the trunk about the hips at `ready`,
   * degrees (provisional).
   */
  export const ARCH: number = 10;

  /*
   * The throw-in's forward flexion of the trunk about the hips at the release,
   * degrees (provisional).
   */
  export const FLEX: number = 15;

  /*
   * The rise of the throw-in's hand path, degrees: the distance-best release
   * angle (Linthorne and Everett 2006).
   */
  export const RELEASE: number = 30;

  /*
   * A football's radius, metres (size 5, 68 to 70 cm around, the Laws of the
   * Game).
   */
  export const BALL: number = 0.11;

  /*
   * How far below the horizontal the dig's platform points before the contact,
   * degrees (provisional).
   */
  export const PLATFORM: number = 40;

  /*
   * How far the dig's platform lifts at the contact, degrees (provisional).
   */
  export const LIFT: number = 10;

  /*
   * The share of the arm's length the hands of a dig or a throw-in's release
   * reach from the shoulders (provisional).
   */
  export const REACH: number = 0.9;

  /*
   * The set position's entry and the return, seconds (provisional).
   */
  export const READY: number = 0.5;

  /*
   * How long the ready stance is held when no hold is given, seconds: the
   * racket's ready position's (`AutoMovieMotionHumanRacket`).
   */
  export const HOLD: number = 0.6;

  /*
   * Plan a ball skill.
   * Parameter context: The action's context.
   * Returns: The plan.
   * When the count is invalid or a modeled release lacks
   * its required reachable aim or prop.
   */
  export function plan(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBallSport.IParams>,
  ): IAutoMovieMotionHumanActionPlan | IAutoMovieMotionHumanPrepared {
    const p: IAutoMovieMotionHumanBallSport.IParams = context.params;
    switch (p.kind) {
      case "dribbleRelease":
      case "chestPass":
      case "bouncePass":
      case "setShot":
      case "handballThrow":
        return ballCourt(context, p.kind);
      case "highHandContest":
        return AutoMovieMotionHumanCourt.highHandContest(context);
      case "volleyballServe":
      case "volleyballSpike":
      case "volleyballBlock":
      case "volleyballReceive":
      case "volleyballSet":
        return courtStroke(
          context,
          p.kind,
          p.contactAt === undefined ? {} : { contact: p.contactAt },
        );
      case "dribble":
      case "dig":
      case "set":
      case "ready":
      case "throwIn":
        break;
    }
    const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
    const m: IAutoMovieMotionHumanActionContext["body"]["measure"] =
      body.measure;
    const count: number = AutoMovieMotionHumanRefusal.Bound.whole(
      "count",
      p.count ?? 4,
    );
    const hold: number = p.hold ?? HOLD;
    AutoMovieMotionHumanRefusal.Bound.least("hold", hold, 0, "s");
    const modifiers: IAutoMovieMotionManner.IModifiers = motionManner(
      context,
      p.manner,
    );
    // The ready stance has no stroke: it is held through `strokeEnd`, as the
    // racket's ready position is.
    const attack: number =
      p.kind === "dribble"
        ? count / BOUNCES
        : p.kind === "throwIn"
          ? 0.35
          : p.kind === "ready"
            ? 0
            : 0.25;
    const phases: IAutoMovieMotionHumanPhases<string> =
      AutoMovieMotionHumanPhases.sequence(context, {
        phases: [
          {
            name: "preparation",
            length: p.kind === "throwIn" ? 0.7 : READY,
            event: false,
          },
          { name: "ready", length: 0, still: true },
          { name: "strokeStart", length: attack },
          { name: "stroke", length: p.kind === "ready" ? 0 : 0.2 },
          {
            name: "strokeEnd",
            length: p.kind === "ready" ? hold : 0.2,
            still: true,
          },
          { name: "relax", length: READY },
        ],
        manner: p.manner,
      });
    const clock: IAutoMovieMotionClock = phases.clock;
    const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
    const into: (t: number) => number = clock.envelope(
      ["start", "ready"],
      ["relax", "end"],
    );
    // The span the arms are planned over: the reach to the place, the hold and the return.
    const span: IAutoMovieMotionHumanArmPlanned.ISpan = {
      start: clock.time("start"),
      ready: clock.time("ready"),
      relax: clock.time("relax"),
      end: clock.time("end"),
    };
    const stroke: (t: number) => number = clock.ratio("strokeStart", "stroke");
    const strokeLinear: (t: number) => number = clock.linear(
      "strokeStart",
      "strokeEnd",
    );
    const arm: number = m.upperArm + m.forearm;
    function local(
      posture: IAutoMovieMotionHumanPosture,
      v: IAutoMovieVector3,
    ): IAutoMovieVector3 {
      return prepareHumanFramePoint({
        origin: { x: 0, y: 0, z: 0 },
        yaw: posture.yaw,
      })(v);
    }
    function rest(
      side: AutoMovieHumanSide,
    ): IAutoMovieMotionHumanArmAngles.IAngles {
      return prepareHumanArmAnglesAngles(side)(context.entry.pose);
    }
    // Each arm's group: the clock is the law's own, lengthened by a slower
    // tempo, so a trajectory too fast for its pace is handed back at once.
    function stretching(): IAutoMovieMotionHumanArmPlanned.ITogether {
      return humanArmPlannedTogether(context.handover, true, context.tempo);
    }
    function crouch(
      depth: number,
      pitch: number,
    ): IAutoMovieMotionHumanPrimitive {
      return humanTrunkPoseCrouch({
        body,
        standing: entry,
        clock,
        rise: ["start", "ready"],
        fall: [
          p.kind === "set" ? "strokeStart" : "relax",
          p.kind === "set" ? "stroke" : "end",
        ],
        depth: depth * m.stature * modifiers.extent,
        pitch,
      });
    }
    const primitives: IAutoMovieMotionHumanPrimitive[] = [];

    // A throw-in's real ball: its grips and its launch.
    let thrown: ReturnType<typeof throwInRelease> = undefined;
    switch (p.kind) {
      case "dribble": {
        const side: AutoMovieHumanSide = p.hand ?? "right";
        const waist = prepareHumanPlacedGrid(body, side, {
          height: "waist",
          lateral: "outside",
          distance: "near",
        });
        const depth: number = 0.25 * arm * modifiers.extent;
        const phase: number = Math.PI * count;
        primitives.push(
          crouch(0.05, 15),
          ...humanPlacedArm({
            body,
            side,
            start: 0,
            end: clock.end,
            rest: rest(side),
            weight: into,
            span,
            together: stretching(),
            // The dribbling elbow bends forward, as the court releases bend
            // it (`ballCourt`), so the hand's goal names its bend instead of
            // searching one at every second the ball's flight is swept.
            bend: "forward",
            place: (posture: IAutoMovieMotionHumanPosture, t: number) => {
              const u: number = strokeLinear(t);
              const down: number = depth * Math.sin(phase * u) ** 2;
              const at: IAutoMovieVector3 = waist(posture);
              return {
                point: { ...at, y: at.y - down },
                facing: { x: 0, y: -1, z: 0 },
              };
            },
          }),
        );
        break;
      }
      case "dig": {
        // The palms meet solid to solid on the platform's line: each stands
        // its hand's reach past the palm off that line (`palmExtent`), so the
        // hands touch rather than pass into each other.
        const shoulders = prepareHumanPlacedShoulders(body);
        const reach: number = REACH * arm;
        primitives.push(crouch(0.08, 25));
        for (const side of ["left", "right"] as const) {
          const sign: number = side === "left" ? 1 : -1;
          const pad: IAutoMovieVector3 = {
            x: sign * palmExtent(body, side),
            y: 0,
            z: 0,
          };
          const facing: IAutoMovieVector3 = { x: -sign, y: 0, z: 0 };
          primitives.push(
            ...humanPlacedArm({
              body,
              side,
              start: 0,
              end: clock.end,
              rest: rest(side),
              weight: into,
              span,
              together: stretching(),
              place: (
                posture: IAutoMovieMotionHumanPosture,
                t: number,
              ): ReturnType<IAutoMovieMotionHumanPlaced.IArm["place"]> => {
                // The platform: nearly straight arms from the displayed shoulders, lifted at the contact.
                const below: number =
                  ((PLATFORM - LIFT * stroke(t)) * Math.PI) / 180;
                const along: IAutoMovieVector3 = local(posture, {
                  x: 0,
                  y: -Math.sin(below),
                  z: Math.cos(below),
                });
                return {
                  point: AutoMovieEngineVector3.add(
                    AutoMovieEngineVector3.add(
                      shoulders(posture),
                      AutoMovieEngineVector3.scale(along, reach),
                    ),
                    local(posture, pad),
                  ),
                  facing: local(posture, facing),
                  forward: along,
                };
              },
              bend: "forward",
            }),
          );
        }
        break;
      }
      case "set": {
        primitives.push(crouch(0.05, 5));
        for (const side of ["left", "right"] as const) {
          const crown = prepareHumanPlacedGrid(body, side, {
            height: "crown",
            lateral: "inside",
            distance: "close",
          });
          const overhead = prepareHumanPlacedGrid(body, side, {
            height: "overhead",
            lateral: "inside",
            distance: "close",
          });
          primitives.push(
            ...humanPlacedArm({
              body,
              side,
              start: 0,
              end: clock.end,
              rest: rest(side),
              weight: into,
              span,
              together: stretching(),
              place: (posture: IAutoMovieMotionHumanPosture, t: number) => ({
                point: AutoMovieEngineVector3.prepareLerp(
                  crown(posture),
                  overhead(posture),
                )(stroke(t)),
                facing: { x: 0, y: 1, z: 0 },
                forward: local(posture, { x: 0, y: 0, z: 1 }),
              }),
              bend: "raised",
            }),
          );
        }
        break;
      }
      case "ready": {
        // Volleyball's ready stance: the dribble's crouch, and each open hand
        // before the waist in front of its shoulder, the palms facing each
        // other and the forearms forward, apart and gripping nothing. The
        // hands stand at the grid's far distance: at its middle one, the
        // crouch's forward lean brought the abdomen onto the forearms.
        primitives.push(crouch(0.05, 15));
        for (const side of ["left", "right"] as const) {
          const waist = prepareHumanPlacedGrid(body, side, {
            height: "waist",
            lateral: "shoulder",
            distance: "far",
          });
          const facing: IAutoMovieVector3 = {
            x: side === "left" ? -1 : 1,
            y: 0,
            z: 0,
          };
          primitives.push(
            ...humanPlacedArm({
              body,
              side,
              start: 0,
              end: clock.end,
              rest: rest(side),
              weight: into,
              span,
              together: stretching(),
              shape: "relaxed",
              place: (posture: IAutoMovieMotionHumanPosture) => ({
                point: waist(posture),
                facing: local(posture, facing),
                forward: local(posture, { x: 0, y: 0, z: 1 }),
              }),
              bend: "forward",
            }),
          );
        }
        break;
      }
      case "throwIn": {
        primitives.push(
          humanTrunkPoseSway({
            body,
            start: 0,
            end: clock.end,
            angles: (t: number) => ({
              pitch: into(t) * (-ARCH + (ARCH + FLEX) * stroke(t)),
              roll: 0,
            }),
          }),
        );
        const heading: IAutoMovieVector3 = local(entry, { x: 0, y: 0, z: 1 });
        const pivot = prepareHumanTrunkPosePivot(body);
        function tilted(pitch: number): IAutoMovieMotionHumanPosture {
          return pivot(entry, { pitch, roll: 0 });
        }
        // Behind the head as the arched trunk carries it, at the head's middle.
        const drawn: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          prepareHumanPlacedJoint(body, "head")(tilted(-ARCH)),
          AutoMovieEngineVector3.add(
            AutoMovieEngineVector3.scale(heading, -BEHIND * arm),
            {
              x: 0,
              y: m.headRadius,
              z: 0,
            },
          ),
        );
        // The release lies where the line rising at RELEASE from there meets the arms' reach about the flexed shoulders.
        const rise: number = (RELEASE * Math.PI) / 180;
        const line: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.scale(heading, Math.cos(rise)),
          { x: 0, y: Math.sin(rise), z: 0 },
        );
        const from: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          drawn,
          prepareHumanPlacedShoulders(body)(tilted(FLEX)),
        );
        const b: number = AutoMovieEngineVector3.dot(from, line);
        const travel: number =
          -b +
          Math.sqrt(
            Math.max(
              0,
              b * b -
                AutoMovieEngineVector3.dot(from, from) +
                (REACH * arm) ** 2,
            ),
          );
        const released: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          drawn,
          AutoMovieEngineVector3.scale(line, travel),
        );

        thrown = throwInRelease(p, clock, released, RELEASE);
        const delivery = AutoMovieEngineVector3.prepareLerp(drawn, released);
        for (const side of ["left", "right"] as const) {
          const beside: IAutoMovieVector3 = local(entry, {
            x: (side === "left" ? 1 : -1) * BALL,
            y: 0,
            z: 0,
          });
          const facing: IAutoMovieVector3 = local(entry, {
            x: side === "left" ? -1 : 1,
            y: 0,
            z: 0,
          });
          primitives.push(
            ...humanPlacedArm({
              body,
              side,
              start: 0,
              end: clock.end,
              rest: rest(side),
              weight: into,
              span,
              together: stretching(),
              place: (_posture: IAutoMovieMotionHumanPosture, t: number) => ({
                point: AutoMovieEngineVector3.add(
                  delivery(stroke(t)),
                  beside,
                ),
                facing,
                forward: { x: 0, y: 1, z: 0 },
              }),
              bend: "raised",
            }),
          );
        }
        break;
      }
    }
    const planned: IAutoMovieMotionHumanActionPlan = {
      ...composeMotionHumanAction({
        base: humanBaseStill(
          clock.end,
          entry,
          humanBasePlants(),
        ),
        clock,
        primitives,
        contact: "stroke",
      }),
      events: phases.events(),
    };
    return thrown === undefined
      ? planned
      : {
          ...planned,
          contacts: [...planned.contacts, ...thrown.contacts],
          launches: [...(planned.launches ?? []), ...thrown.launches],
        };
  }
}

/*
 * How far a hand's solid reaches past its palm along the palm's normal,
 * metres: the farthest any collider of the hand lies along that normal from
 * the palm's point, read in the hand's rest frame by the collider's support
 * mapping (`AutoMovieEnginePhysics.preparePhysicalShapeSupport`, Gilbert, Johnson
 * and Keerthi 1988). Two palms laid face to face, each this far from the plane
 * between them, meet solid to solid there; laid on one point, the solids of
 * two hands pass into each other by twice it. Zero for a hand without
 * colliders.
 * Parameter body: The body.
 * Parameter side: The hand.
 * Returns: Metres, not negative.
 */
function palmExtent(
  body: IAutoMovieMotionHumanActionContext["body"],
  side: AutoMovieHumanSide,
): number {
  const palm: IAutoMovieMotionHumanTouchEffector.ILocalResult =
    prepareHumanTouchEffectorLocal(body, side)({
      surface: "palm",
      shape: "flat",
    });
  let extent: number = 0;
  for (const segment of body.colliders.segments) {
    if (segment.bone !== `${side}Hand`) continue;
    const pose: IAutoMovieRigidTransform = {
      position: segment.offset,
      rotation: segment.rotation,
    };
    for (const shape of segment.shapes) {
      const support: ReturnType<
        typeof AutoMovieEnginePhysics.preparePhysicalShapeSupport
      > = AutoMovieEnginePhysics.preparePhysicalShapeSupport(shape);
      extent = Math.max(
        extent,
        AutoMovieEngineVector3.dot(
          AutoMovieEngineVector3.subtract(
            support(pose, palm.normal),
            palm.point,
          ),
          palm.normal,
        ),
      );
    }
  }
  return extent;
}
