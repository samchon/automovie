import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanStrikingAdvance,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanBaseUnder } from "../../compose/internal/humanBaseUnder";
import { prepareMotionClock } from "../../compose/internal/prepareMotionClock";
import { prepareCarryHumanPosture } from "../../posture/internal/carryHumanPosture";
import { prepareLowerHumanPosture } from "../../posture/internal/prepareLowerHumanPosture";
import { StrikingLegGoals } from "./StrikingLegGoals";
import { StrikingTarget } from "./StrikingTarget";
import { HUMAN_POSTURE_KNEE } from "../../posture/internal/HUMAN_POSTURE_KNEE";

/*
 * The advance of a stroke: how the body goes with a held tool's cut, thrust or
 * presentation. The leading foot, the one on the tool's side, leaves the floor,
 * lands its travel ahead along a line and comes back; the pelvis is carried a
 * share of that travel and lowered until both legs reach their feet. A lunge's
 * full travel is `LUNGE` of the stature and a step's `STEP` (both provisional:
 * fencing studies report lunge lengths, and none was read for this pass); a
 * stroke takes less when its target needs less, as fencing measure works
 * (`HumanSword.aim`).
 */
export namespace StrikingAdvance {
  /*
   * The leading foot's travel in a lunge, a share of the stature (provisional).
   */
  export const LUNGE: number = 0.45;

  /*
   * The leading foot's travel in a step, a share of the stature (provisional).
   */
  export const STEP: number = 0.2;

  /*
   * The pelvis's travel as a share of the leading foot's (provisional).
   */
  export const CARRY: number = 0.55;

  /*
   * The leading foot's full travel of an advance, metres.
   */
  export function travel(
    context: ITravelContext,
    advance: IAutoMovieMotionHumanStrikingAdvance.Advance,
  ): number {
    return advance === "none"
      ? 0
      : (advance === "lunge" ? LUNGE : STEP) * context.body.measure.stature;
  }

  /*
   * An advancing stroke's foot plants: the rear foot throughout; the lead foot
   * until the stroke starts and again from the stroke, to the relax unless the
   * striker stays forward.
   * Parameter lead: The lead side, the advancing foot's.
   * Parameter clock: The stroke's phrase clock.
   * Parameter stay: Whether the striker stays forward.
   * Returns: The plants, shares of the stroke.
   */
  export function plants(
    lead: AutoMovieHumanSide,
    clock: IAutoMovieMotionClock,
    stay: boolean,
  ): IAutoMovieMotionHumanContactWindow[] {
    const leadFoot: BasePlantPart = lead === "left" ? "leftFoot" : "rightFoot";
    const rearFoot: BasePlantPart = lead === "left" ? "rightFoot" : "leftFoot";
    function ratio(name: string): number {
      return clock.time(name) / clock.end;
    }
    function plant(
      part: BasePlantPart,
      from: number,
      to: number,
    ): IAutoMovieMotionHumanContactWindow {
      return {
        part,
        kind: "plant",
        start: from,
        end: to,
        support: { kind: "ground" },
      };
    }
    return [
      plant(rearFoot, 0, 1),
      plant(leadFoot, 0, ratio("strokeStart")),
      plant(leadFoot, ratio("stroke"), stay ? 1 : ratio("relax")),
    ];
  }
  /*
   * Prepare the entry base, or the lead foot's advance on the stroke's phrase
   * clock. Travel is metres from strokeStart to stroke, followed by the
   * original relax-to-end recovery unless stay keeps the landed foot.
   */
  export function prepareBase(
    context: IAutoMovieMotionHumanActionContext,
    stroke: IAutoMovieMotionHumanStrikingAdvance.IBaseStroke,
  ): IAutoMovieMotionHumanActionPlan {
    const clock: IAutoMovieMotionClock = stroke.clock;
    const end: number = clock.end;
    if (stroke.advance === "none") return humanBaseUnder(context, end);
    const length: number = stroke.travel ?? travel(context, stroke.advance);
    const lead: AutoMovieHumanSide = stroke.tool.side;
    const lift: number = 0.02 * context.body.measure.stature;
    const out: (t: number) => number = prepareMotionClock(
      clock,
      "strokeStart",
      "stroke",
    ).progress;
    const back: (t: number) => number = stroke.stay
      ? (): number => 0
      : prepareMotionClock(clock, "relax", "end").progress;
    const stand: ReturnType<typeof prepareStood> = prepareStood(
      context,
      lead,
      stroke.line,
    );
    return {
      end,
      events: [],
      contacts: plants(lead, clock, stroke.stay),
      posture: (
        t: number,
        _channels?: readonly AutoMovieMotionHumanChannel[],
      ): IAutoMovieMotionHumanPosture => {
        const going: number = out(t);
        const coming: number = back(t);
        const along: number = going - coming;
        const swinging: boolean =
          (going > 0 && going < 1) || (coming > 0 && coming < 1);
        const u: number = going < 1 ? going : coming;
        return stand(
          length * along,
          swinging ? lift * 4 * u * (1 - u) : null,
        );
      },
    };
  }

  /*
   * Prepare the body with its lead foot advanced along the given world line.
   * The pelvis follows CARRY of the foot's travel and the original native lower
   * keeps both legs in reach; raised is metres or null for planting.
   * Parameter context: The current native body and entry posture/feet.
   * Parameter lead: The advancing foot.
   * Parameter line: The world horizontal travel direction.
   * Returns: The reader, from the metres of lead-foot travel and the swinging
   * foot's height in metres (null when planted), of the original carried and
   * lowered posture with both actual leg goals.
   */
  export function prepareStood(
    context: Pick<IAutoMovieMotionHumanActionContext, StoodContext>,
    lead: AutoMovieHumanSide,
    line: IAutoMovieVector3,
  ): (along: number, raised: number | null) => IAutoMovieMotionHumanPosture {
    const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
    const feet: Record<
      AutoMovieHumanSide,
      IAutoMovieMotionHumanFoot.IPlacement
    > = StrikingTarget.feet(context.entry);
    const identity: IAutoMovieQuaternion = AutoMovieEngineQuaternion.identity();
    const stay: IAutoMovieMotionHumanFoot.IPlacement = feet[lead];
    // The entry posture carried by the frame the pelvis follows, and lowered
    // to where the legs reach their feet.
    const carry: ReturnType<ReturnType<typeof prepareCarryHumanPosture>> =
      prepareCarryHumanPosture({ position: entry.root, rotation: identity })(
        entry,
      );
    const lower: ReturnType<ReturnType<typeof prepareLowerHumanPosture>> =
      prepareLowerHumanPosture(context.body)(HUMAN_POSTURE_KNEE);
    return (
      along: number,
      raised: number | null,
    ): IAutoMovieMotionHumanPosture => {
      const advanced: IAutoMovieMotionHumanFoot.IPlacement = {
        ankle: AutoMovieEngineVector3.add(stay.ankle, {
          x: line.x * along,
          y: raised ?? 0,
          z: line.z * along,
        }),
        rotation: stay.rotation,
      };
      const placed: Record<
        AutoMovieHumanSide,
        IAutoMovieMotionHumanFoot.IPlacement
      > =
        lead === "left"
          ? { ...feet, left: advanced }
          : { ...feet, right: advanced };
      const carried: IAutoMovieMotionHumanPosture = carry({
        position: AutoMovieEngineVector3.add(
          entry.root,
          AutoMovieEngineVector3.scale(line, CARRY * along),
        ),
        rotation: identity,
      });
      const planted: boolean = raised === null;
      return lower({
        ...carried,
        limbs: {
          ...carried.limbs,
          // The leg goals follow the moment's placed feet.
          ...StrikingLegGoals.prepare(
            context.body,
            placed,
            lead === "left"
              ? { left: planted, right: true }
              : { left: true, right: planted },
          )(),
        },
      });
    };
  }

  /** The `body` of the `context` argument of `travel`. */
  export interface ITravelContextBody {
    measure: Pick<IAutoMovieMotionHumanBody["measure"], "stature">;
  }

  /** The `context` argument of `travel`. */
  export interface ITravelContext {
    body: ITravelContextBody;
  }
}

/*
 * The alternatives of `StoodContext`'s site.
 */
type StoodContext = "body" | "entry";

/*
 * The alternatives of `BasePlantPart`'s site.
 */
type BasePlantPart = "leftFoot" | "rightFoot";
