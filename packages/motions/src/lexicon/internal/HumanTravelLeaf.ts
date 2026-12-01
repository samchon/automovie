import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanTravelLeaf,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanGrip } from "../../authoring/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanTravelLeafWalk } from "./humanTravelLeafWalk";

/*
 * Opening a door by its handle and holding it while the leaf swings: the hand
 * reaches the handle, closes on it and goes with it, the person standing while
 * the arm keeps the handle from there and walking round with the leaf when it
 * would not.
 * Register `HumanTravelLeaf.openDoor` to use it.
 *
 * The leaf's swing is the scene's: the door is a prop whose handle moves within
 * it, and the hand follows the handle at every second
 * (`AutoMovieMotionHumanGrip.on`, one planned arm over the reach and the hold,
 * clear of the body). The reach is an aimed movement onto the handle, timed at
 * the performer's skill by its distance and the handle's width
 * (`IAutoMovieMotionHumanPhasesAimed`); a handle below the standing reach,
 * such as a car door's, is taken leaning toward it (the reach's lean
 * recourse, solved on the base beneath), the shoulder carried forward over the
 * handle. The body stands on its entry feet (`AutoMovieMotionHumanBase.stand`)
 * while the arm's own fit keeps the hand on the handle from there through the
 * leaf's swing (`humanTravelLeafHolds`). Otherwise it keeps the place relative
 * to the leaf it took the handle from, walking backward and round with it,
 * facing it, at the handle's pace (`humanTravelLeafWalk`), so the arm holds the
 * handle from the stance it took it in. Events: `held`, when the hand has
 * closed on the handle, with the grip's own (`grip`, `gripClosed`) and the
 * walk's footfalls.
 *
 * Refuses (affordance, `handle`) when the door names no such point, (parameter,
 * `duration`) when the hold would end before the hand reaches the handle,
 * (reach, `handle`) when the leaf swings faster than the person can walk round
 * with it, naming the largest swing followed, and as the grip and its reach
 * refuse a handle the arm cannot keep.
 */
export namespace HumanTravelLeaf {
  /*
   * Open a door by its handle and hold it for the action's duration.
   */
  export const openDoor: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanTravelLeaf.IParams> =
    AutoMovieMotionHumanAuthoring.law<IAutoMovieMotionHumanTravelLeaf.IParams>({
      name: "openDoor",
      interrupts: AutoMovieMotionHumanCut.table({
        rows: [
          { target: "walk", window: { start: 0, end: 1 }, blend: "deliberate" },
        ],
      }),
      yields: ["head"],
      plan: (
        context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanTravelLeaf.IParams>,
      ): IAutoMovieMotionHumanAuthoring.IAct => {
        const p: IAutoMovieMotionHumanTravelLeaf.IParams = context.params;
        const side: AutoMovieHumanSide = p.hand ?? "right";
        const door: IAutoMovieMotionHumanPropReader = context.prop(p.door);
        if (door.prop.points[p.handle] === undefined)
          throw new AutoMovieMotionHumanRefusal({
            kind: "affordance",
            axis: "handle",
            value: p.handle,
            feasible: {
              kind: "alternatives",
              values: Object.keys(door.prop.points),
            },
            reason: `${p.door} has no point ${p.handle} to take hold of`,
            fix: "name one of the door's points",
          });
        const handle: IAutoMovieMotionFrameTargetSite = {
          type: "site",
          entity: p.door,
          site: p.handle,
        };

        // The reach: from the entering hand to the handle, onto a target as
        // wide as the handle's grip (its aperture, or the hand's breadth).
        const affordance: IAutoMovieAffordance | undefined =
          door.prop.affordances?.find(
            (a: IAutoMovieAffordance): boolean => a.id === p.handle,
          );
        const reach: number = AutoMovieEngineVector3.distance(
          AutoMovieMotionHumanFrame.at(context, {
            target: { type: "link", link: `${side}Hand` },
            seconds: 0,
          }).position,
          AutoMovieMotionHumanFrame.at(context, { target: handle, seconds: 0 })
            .position,
        );
        const phases: IAutoMovieMotionHumanPhases<Instant> =
          AutoMovieMotionHumanPhases.sequence(context, {
            phases: [
              {
                name: "reach",
                length: {
                  type: "aimed",
                  reach,
                  target:
                    affordance?.aperture ?? context.body.measure.handBreadth,
                },
                event: false,
              },
              { name: "held", length: { type: "at", seconds: p.duration } },
            ],
          });
        if (!(phases.at("held") < p.duration))
          throw new AutoMovieMotionHumanRefusal({
            kind: "parameter",
            axis: "duration",
            value: p.duration,
            feasible: {
              kind: "range",
              minimum: phases.at("held"),
              maximum: null,
              unit: "s",
              open: "minimum",
            },
            reason: `the hand reaches the handle ${phases.at("held").toFixed(3)} s in, so a door held for ${p.duration} s is never held`,
            fix: "hold the door longer",
          });
        // Standing while the arm holds the handle from there; walking round
        // with the leaf, the take's stance kept in its frame, once standing
        // would lose it.
        const standing: IAutoMovieMotionHumanActionPlan =
          AutoMovieMotionHumanBase.stand(context, { phases });
        const walked: IAutoMovieMotionHumanActionPlan | null =
          humanTravelLeafWalk.plan(context, {
            duration: phases.duration,
            take: phases.at("held"),
            handle,
            side,
            standing,
          });
        const base: IAutoMovieMotionHumanActionPlan = walked ?? standing;
        return {
          phases,
          base,
          parts: [
            AutoMovieMotionHumanGrip.on(
              context,
              {
                phases,
                target: handle,
                side,
                from: "start",
                at: "held",
                take: false,
                // A handle below or beyond the standing reach, such as a
                // car door's, is taken leaning toward it, the shoulder carried
                // forward over the handle, as master's door law took it; the
                // act's lean leans none where the handle is within reach.
                recourse: ["lean"],
                // The reach's recourse judges the handle on this base, as
                // the reach check at prepare does.
                beneath: (seconds: number): IAutoMovieMotionHumanPosture =>
                  base.posture(seconds),
                // The closure opens the hand on the way, fitted to the
                // leaning reach.
                digits: { open: "closure" },
              },
            ),
          ],
        };
      },
    });
}

/*
 * The opening's instants.
 */
type Instant = "start" | "reach" | "held" | "end";
