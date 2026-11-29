import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieMotionHumanSword,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { readHumanSegmentLeaf } from "../../perform/internal/readHumanSegmentLeaf";
import { StrikingBlade } from "../../striking/internal/StrikingBlade";
import { StrikingHeld } from "../../striking/internal/StrikingHeld";
import { StrikingRoll } from "../../striking/internal/StrikingRoll";
import { HumanSword } from "./HumanSword";
import { HumanSwordFollow } from "./HumanSwordFollow";
import { HumanSwordLanding } from "./HumanSwordLanding";
import { HumanSwordTiming } from "./HumanSwordTiming";
import { turnedHandFrame } from "./turnedHandFrame";

/*
 * Cut along one of the eight lines at a given speed of the striking part: the
 * landing part passes through the target at the decisive instant (`stroke`),
 * edge leading, at that speed. A target beyond the arm with the chosen advance
 * is refused on `target`.
 * Parameter speed: The striking part's peak speed at contact, metres a second, at
 * novice and at elite skill, read on the performer's `speed` skill:
 * `SPEED.cut` for a blade, or a row's own measured band for an implement
 * (`HumanSportSwing.BAT_SPEED` and its siblings).
 * Returns: The cut's law, named `swordCut` at every speed, so a row of it is of
 * the cut's family.
 */
export function HumanSwordCutAt(
  speed: readonly [number, number],
): IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanSword.ICut> {
  return {
    name: "swordCut",
    interrupts: StrikingHeld.follows("strokeEnd"),
    plan: (
      context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSword.ICut>,
    ): IAutoMovieMotionHumanActionPlan => {
      const s: IAutoMovieMotionHumanSword.ISetup = HumanSword.setup(context);
      // What lands is the held thing's own striking part: `LANDS.cut` along
      // its edge from the hand's end, or its working point when it declares
      // no edge.
      const back: number =
        s.tool.span === null
          ? 0
          : s.tool.span[1] -
            HumanSword.LANDS.cut * (s.tool.span[1] - s.tool.span[0]);
      const a: IAutoMovieMotionHumanSword.IAim = HumanSword.aim(
        context,
        s,
        s.tool.length - back,
      );
      const [out, up]: readonly [number, number] =
        HumanSword.LINES[context.params.from ?? "above"];
      const origin: IAutoMovieVector3 = s.world({ out, up, forward: 0 }, a.yaw);
      const travel: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
        origin,
        -1,
      );

      // The contact pose: the landing part on the target, the edge leading
      // along the travel, the blade's lean and turn as the arm holds them.
      const chosen: IAutoMovieMotionHumanStrikingHeld.IHandFrame =
        HumanSwordLanding.frame(context, {
          tool: s.tool,
          back,
          target: a.target,
          reach: a.reach,
          travel,
          cone: HumanSword.CONE,
          posture: a.posture,
        });
      if (context.params.target !== undefined)
        StrikingRoll.reachable(
          context,
          s.tool,
          chosen,
          back,
          a.posture,
          HumanSword.FIX,
        );
      // The arm shows the cut on one elbow path, its swivel continued from
      // the entry frame by frame (`readHumanSegmentLeaf.swivels`), and a
      // landing whose path loses its admitted arc on the way, the forearm's
      // twist run out, is refused there. The cut states its edge, so only the
      // blade's lean is free: the landing chosen first, then leaned about the
      // travel through the target inside the cone, the nearest first, until
      // one path continues; where none does, the chosen landing's refusal
      // stands, the cut's own.
      const along: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(travel);
      const asked: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.subtract(a.target, a.reach),
      );
      let first: AutoMovieMotionHumanRefusal | undefined;
      for (const lean of LEANS) {
        const leant: IAutoMovieMotionHumanStrikingHeld.IHandFrame =
          turnedHandFrame(chosen, a.target, along, lean);
        if (
          lean !== 0 &&
          (Math.acos(
            Math.min(
              1,
              AutoMovieEngineVector3.dot(
                AutoMovieEngineQuaternion.rotateVector(
                  leant.rotation,
                  s.tool.axis,
                ),
                asked,
              ),
            ),
          ) *
            180) /
            Math.PI >
            HumanSword.CONE
        )
          continue;
        try {
          const laid: IAutoMovieMotionHumanActionPlan = lay(leant);
          readHumanSegmentLeaf.swivels(laid, context.body, context.entry.pose);
          return laid;
        } catch (error) {
          if (
            !(error instanceof AutoMovieMotionHumanRefusal) ||
            error.kind !== "reach"
          )
            throw error;
          first ??= error;
        }
      }
      throw first!;

      function lay(
        landed: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
      ): IAutoMovieMotionHumanActionPlan {
        const axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
          landed.rotation,
          s.tool.axis,
        );
        const about: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
          AutoMovieEngineVector3.cross(axis, travel),
        );
        // The chamber: the upper arm along the line of attack and the forearm
        // square to it, raised toward where the cut comes from.
        const chamber: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          s.shoulder,
          AutoMovieEngineVector3.add(
            AutoMovieEngineVector3.scale(a.line, context.body.measure.upperArm),
            AutoMovieEngineVector3.scale(origin, context.body.measure.forearm),
          ),
        );
        function path(
          progress: number,
        ): IAutoMovieMotionHumanStrikingHeld.IHandFrame {
          return {
            rotation: AutoMovieEngineQuaternion.multiply(
              AutoMovieEngineQuaternion.fromAxisAngle(
                about,
                -HumanSword.SWING * (1 - progress),
              ),
              landed.rotation,
            ),
            // Past the target the edge goes on the way it came, the second
            // half of the unit mirroring the first.
            point:
              progress <= 1
                ? AutoMovieEngineVector3.lerp(chamber, landed.point, progress)
                : AutoMovieEngineVector3.add(
                    landed.point,
                    AutoMovieEngineVector3.scale(
                      AutoMovieEngineVector3.subtract(landed.point, chamber),
                      progress - 1,
                    ),
                  ),
          };
        }
        const entered: IAutoMovieMotionHumanStrikingHeld.IHandFrame =
          HumanSword.held(context, s.tool.side);
        // The landing part passes the target at the speed: its velocity per
        // unit of progress at contact, the hand's chord plus the turn's
        // `SWING` (radians) about `about` of the arm from the grip to the
        // landing part, is the length the unit is timed on.
        const arm: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
          landed.rotation,
          AutoMovieEngineVector3.subtract(
            s.tool.tip,
            AutoMovieEngineVector3.scale(s.tool.axis, back),
          ),
        );
        const clock: IAutoMovieMotionClock = HumanSword.timed(
          context,
          AutoMovieEngineVector3.length(
            AutoMovieEngineVector3.add(
              AutoMovieEngineVector3.subtract(landed.point, chamber),
              AutoMovieEngineVector3.scale(
                AutoMovieEngineVector3.cross(about, arm),
                (HumanSword.SWING * Math.PI) / 180,
              ),
            ),
          ),
          s.skill(speed),
          1,
          0,
          HumanSwordTiming.travel(s.tool, entered, path(0)),
          HumanSword.taken(context.params)
            ? 0
            : HumanSwordTiming.travel(s.tool, path(2), entered),
        );

        // The landing follows a target that moves after the start.
        const follow: HumanSwordFollow.IFollower = HumanSwordFollow(
          context,
          a.target,
          clock.at("stroke"),
        );
        const planned: IAutoMovieMotionHumanActionPlan = StrikingBlade.plan(
          context,
          {
            tool: s.tool,
            clock,
            path,
            back,
            follow: follow.at,
            support: s.support,
            advance: a.advance,
            travel: a.travel,
            line: a.line,
            stay: HumanSword.taken(context.params),
            stop: HumanSword.stopped(
              context,
              HumanSword.weak(s.tool, path(0)),
              HumanSword.weak(s.tool, landed),
              a.target,
              a.line,
            ),
          },
        );
        return planned;
      }
    },
  };
}

/*
 * The blade's leans about its travel a cut lays, degrees, the chosen landing's
 * own first, then by distance from it; those outside the cone are passed over.
 */
const LEANS: readonly number[] = [0, 10, -10, 20, -20, 30, -30, 40, -40];
