import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanActionName,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanRacket,
  IAutoMovieMotionManner,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { composeMotionHumanAction } from "../../compose/internal/composeMotionHumanAction";
import { humanArmPlannedTogether } from "../../compose/internal/humanArmPlannedTogether";
import { humanBasePlants } from "../../compose/internal/humanBasePlants";
import { humanBaseStill } from "../../compose/internal/humanBaseStill";
import { humanHeldGrip } from "../../compose/internal/humanHeldGrip";
import { humanHeldHold } from "../../compose/internal/humanHeldHold";
import { humanPlacedArm } from "../../compose/internal/humanPlacedArm";
import { humanTrunkPoseCrouch } from "../../internal/trunk-pose/humanTrunkPoseCrouch";
import { motionHumanHeld } from "../../compose/internal/motionHumanHeld";
import { motionManner } from "../../compose/internal/motionManner";
import { prepareHumanArmAnglesAngles } from "../../compose/internal/prepareHumanArmAnglesAngles";
import { prepareHumanPlacedGrid } from "../../compose/internal/prepareHumanPlacedGrid";
import { prepareHumanPlacedShoulders } from "../../compose/internal/prepareHumanPlacedShoulders";
import { prepareMotionClockWave } from "../../compose/internal/prepareMotionClockWave";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { prepareHumanFramePoint } from "../../posture/internal/prepareHumanFramePoint";
import { courtStroke } from "./courtStroke";
import { racketClock } from "./racketClock";
import { racketStance } from "./racketStance";

/*
 * Racket stroke dispatch and the original solo racket or golf positions. The
 * following positions use an implied handle.
 *
 * - Ready position: the feet step in sequence to two shoulder widths, the pelvis
 *   lowers by 4 % of stature and the trunk leans 15 degrees, the racket hand on
 *   the handle at waist height before the body and the other hand a hand ahead
 *   on the throat (provisional places). The racket rides the trunk: the
 *   handle's place, read on the standing body, is carried with the shoulders
 *   and the trunk's heading.
 * - Split step: from the ready position's width, a small hop of 3 % of the
 *   stature (provisional) in 0.3 s, landing a quarter shoulder width wider on
 *   each side, the step that precedes every stroke (Elliott et al. 1986 place
 *   it before the serve's backswing; here before any stroke).
 * - Golf address: the trunk hinges 35 degrees at the hips over slightly flexed
 *   knees (provisional), the two hands together on the grip hanging `HANG` of
 *   the arm below the shoulders, and the waggle moves them a twentieth of the
 *   arm forward and back twice.
 *
 * Each is a phrase: into the position in 0.6 s, the stroke (the hop or the
 * waggle), held, and back in 0.6 s.
 *
 * Court strokes delegate to `courtStroke`, which can read a previously held
 * racket's frame and targets a timed contact.
 */
export namespace AutoMovieMotionHumanRacket {
  /*
   * The action's name.
   */
  export const name: AutoMovieMotionHumanActionName = "racket";

  /*
   * Cancel table.
   */
  export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] =
    AutoMovieMotionHumanCut.table({
      rows: [
        { target: "stand", window: "fromRelax", blend: "smooth" },
        { target: "racket", window: "fromStrokeEnd", blend: "quick" },
        { target: "walk", window: "fromRelax", blend: "smooth" },
        { target: "run", window: "fromRelax", blend: "smooth" },
      ],
    });

  /*
   * How far below the shoulders the golfer's upper hand grips, arm lengths
   * (provisional): the elbows a little soft.
   */
  export const HANG: number = 0.8;

  /*
   * Plan a racket or golf position.
   * Parameter context: The action's context.
   * Returns: The plan.
   * When the hold is negative.
   */
  export function plan(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRacket.IParams>,
  ): IAutoMovieMotionHumanActionPlan {
    const p: IAutoMovieMotionHumanRacket.IParams = context.params;
    if (
      p.kind !== "readyPosition" &&
      p.kind !== "splitStep" &&
      p.kind !== "golfAddress"
    )
      return courtStroke(context, p.kind, {
        ...(p.contactAt === undefined ? {} : { contact: p.contactAt }),
        ...(p.implement === undefined ? {} : { implement: p.implement }),
      });
    const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
    const m: IAutoMovieMotionHumanActionContext["body"]["measure"] =
      body.measure;
    const hold: number = p.hold ?? 0.6;
    AutoMovieMotionHumanRefusal.Bound.least("hold", hold, 0, "s");
    const modifiers: IAutoMovieMotionManner.IModifiers = motionManner(
      context,
      p.manner,
    );
    const side: AutoMovieHumanSide = p.hand ?? "right";
    const other: AutoMovieHumanSide = side === "right" ? "left" : "right";
    const phases: IAutoMovieMotionHumanPhases<string> = racketClock(
      context,
      p.kind,
      hold,
    );
    const clock: IAutoMovieMotionClock = phases.clock;
    const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
    const into: (t: number) => number = clock.envelope(
      ["start", "ready"],
      ["relax", "end"],
    );
    const span: IAutoMovieMotionHumanArmPlanned.ISpan = {
      start: clock.time("start"),
      ready: clock.time("ready"),
      relax: clock.time("relax"),
      end: clock.time("end"),
    };
    function local(
      posture: IAutoMovieMotionHumanPosture,
      v: IAutoMovieVector3,
    ): IAutoMovieVector3 {
      return prepareHumanFramePoint({
        origin: { x: 0, y: 0, z: 0 },
        yaw: posture.yaw,
      })(v);
    }
    const leftward: IAutoMovieVector3 = local(entry, { x: 1, y: 0, z: 0 });
    const arm: number = m.upperArm + m.forearm;
    const shoulders = prepareHumanPlacedShoulders(body);
    const primitives: IAutoMovieMotionHumanPrimitive[] = [];
    let held: IAutoMovieMotionHumanHeld.IHeld | undefined;
    let contacts: IAutoMovieMotionHumanContactWindow[] =
      humanBasePlants();
    function grip(
      hand: AutoMovieHumanSide,
      place: (
        posture: IAutoMovieMotionHumanPosture,
        t: number,
      ) => IAutoMovieVector3,
      bend: PlanGripBend,
    ): IAutoMovieMotionHumanPrimitive[] {
      const facing: IAutoMovieVector3 = {
        x: hand === "left" ? 1 : -1,
        y: 0,
        z: 0,
      };
      return humanPlacedArm({
        body,
        side: hand,
        start: 0,
        end: clock.end,
        rest: prepareHumanArmAnglesAngles(hand)(context.entry.pose),
        weight: into,
        span,
        // The clock is the law's own and a slower tempo lengthens it, except
        // a split step's, whose stroke start is fixed.
        together: humanArmPlannedTogether(
          context.handover,
          p.kind !== "splitStep",
          context.tempo,
        ),
        surface: "grip",
        shape: "fist",
        place: (posture: IAutoMovieMotionHumanPosture, t: number) => ({
          point: place(posture, t),
          facing: local(posture, facing),
          forward: local(posture, { x: 0, y: 0, z: 1 }),
        }),
        bend,
      });
    }

    if (p.kind === "readyPosition" || p.kind === "splitStep") {
      // The racket rides the trunk that holds it. Its handle's place, at
      // waist height before the standing body (the grid's place), is kept in
      // the trunk's own frame from the shoulders. It is carried with the
      // posture's shoulders and heading, so the stance's lean and the split
      // step's hop move the hands with the arms that hold them. A place read
      // off the pelvis would hold still while the unloading trunk rises in the
      // hop, and the arms would fold about the hands.
      const standing: IAutoMovieMotionHumanPosture = {
        root: { x: 0, y: 0, z: 0 },
        yaw: 0,
        pitch: 0,
        roll: 0,
        joints: {},
        limbs: {},
      };
      const handle: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        prepareHumanPlacedGrid(body, side, {
          height: "waist",
          lateral: "centre",
          distance: "mid",
        })(standing),
        shoulders(standing),
      );
      function racketPlace(
        posture: IAutoMovieMotionHumanPosture,
      ): IAutoMovieVector3 {
        return AutoMovieEngineVector3.add(
          shoulders(posture),
          AutoMovieEngineQuaternion.rotateVector(
            humanPostureHeading(posture),
            handle,
          ),
        );
      }
      const stance: ReturnType<typeof racketStance> = racketStance(
        context,
        clock,
        side,
        leftward,
        p.kind === "splitStep",
        modifiers.extent,
      );
      contacts = stance.contacts;
      if (p.implement !== undefined)
        held = motionHumanHeld(context, side, p.implement);
      primitives.push(
        ...stance.primitives,
        ...grip(side, racketPlace, "front"),
        ...grip(
          other,
          // A hand's length ahead of the racket hand along the heading, on the racket's throat.
          (posture: IAutoMovieMotionHumanPosture) =>
            AutoMovieEngineVector3.add(
              racketPlace(posture),
              local(posture, { x: 0, y: 0, z: m.hand }),
            ),
          "front",
        ),
      );
    } else {
      primitives.push(
        humanTrunkPoseCrouch({
          body,
          standing: entry,
          clock,
          rise: ["start", "ready"],
          fall: ["relax", "end"],
          depth: 0.02 * m.stature,
          pitch: 35 * modifiers.extent,
        }),
      );
      const wave: (t: number) => number = prepareMotionClockWave(
        clock,
        ["strokeStart", "strokeEnd"],
        2,
      );
      const waggle: number = 0.05 * arm;
      const below: number = arm * HANG;
      for (const hand of ["left", "right"] as const) {
        const beside: IAutoMovieVector3 = {
          x: (hand === "left" ? 0.5 : -0.5) * m.hand * 0.3,
          y: hand === side ? -m.hand * 0.4 : 0,
          z: 0,
        };
        primitives.push(
          ...grip(
            hand,
            (posture: IAutoMovieMotionHumanPosture, t: number) => {
              // Hanging below the shoulders: their midpoint dropped by `HANG` of the arm, which leaves the lower hand's wrist inside the arm's reach through the waggle.
              const shoulder: IAutoMovieVector3 =
                shoulders(posture);
              return AutoMovieEngineVector3.add(
                { x: shoulder.x, y: shoulder.y - below, z: shoulder.z },
                AutoMovieEngineVector3.add(
                  local(posture, { x: 0, y: 0, z: waggle * wave(t) }),
                  local(posture, beside),
                ),
              );
            },
            "forward",
          ),
        );
      }
    }
    const plan: IAutoMovieMotionHumanActionPlan = {
      ...composeMotionHumanAction({
        base: humanBaseStill(clock.end, entry, contacts),
        clock,
        primitives,
        contact: "stroke",
      }),
      events: phases.events(),
    };
    return held === undefined
      ? plan
      : {
          ...plan,
          contacts: [...plan.contacts, humanHeldGrip(held)],
          holds: [humanHeldHold(context, held)],
        };
  }
}

/*
 * The alternatives of `PlanGripBend`'s site.
 */
type PlanGripBend = "front" | "forward";
