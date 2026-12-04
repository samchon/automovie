import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionPropLaunch,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanTrunkRegion } from "../../internal/trunk-pose/prepareHumanTrunkRegion";
import { prepareExerciseKeyFrom } from "../../internal/exercise-keys/prepareExerciseKeyFrom";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanGripFrame } from "../../internal/object-grips/prepareHumanGripFrame";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../internal/body-kinematics/prepareResolveHumanPosture";
import { throwObjectLaunch } from "../../throwing/internal/throwObjectLaunch";
import { AquaticPosture } from "./AquaticPosture";

/*
 * Water polo support, throwing and defending. The eggbeater follows the opposed
 * kick and hip and foot variables in Oliveira et al. (PMID 25599265).
 */
export namespace AquaticPolo {
  /*
   * Polo player using opposed eggbeater kicks and a staged attack, block or
   * save.
   */
  export function plan(
    context: AquaticPosture.Context,
    water: number,
  ): IAutoMovieMotionHumanActionPlan {
    const { body, params, entry } = context;
    const side: AutoMovieHumanSide = params.side ?? "right";
    const handed: number = side === "left" ? 1 : -1;
    const attack: boolean =
      params.role !== "defend" && params.role !== "keeper";
    const keeper: boolean = params.role === "keeper";
    const minimum: number = 2.3;
    const release: number = 1.28;
    const draw: number = 0.94;
    const relax: number = 1.57;
    const intoThrow: number = release - draw;
    const outOfThrow: number = relax - release;
    const riseHeight: number = keeper ? 0.26 : 0.19;
    // The eggbeater stance: the legs kicking, both hands sculling under the
    // surface.
    const stance: IAutoMovieMotionHumanExerciseKey.ILimb = {
      hip: 53,
      spread: 23,
      knee: 90,
      shoulder: 35,
      raise: 45,
      elbow: 65,
    };
    const keyed: ReturnType<typeof AquaticPosture.prepareKey> =
      AquaticPosture.prepareKey(entry.posture);
    const exercise = prepareExerciseKeyFrom(body);
    const { share } = AutoMovieEngineMotionSampling.prepareMinimumJerk();
    const base: IAutoMovieMotionHumanPosture = keyed(
      exercise({ neck: -5 }, stance),
    );
    const mouth: number =
      prepareHumanTrunkRegion({
        body,
        region: "mouth",
      })(base).point.y - base.root.y;
    const mouthHeight: number = water + 0.055 - mouth;
    const phaseOffset: number = params.ratio ?? 0;

    /*
     * One leg's researched cycle topology, with provisional angle ranges in
     * clinical degrees.
     */
    function kick(phase: number) {
      return {
        hip: 51 + 13 * Math.cos(phase),
        spread: 27 + 9 * Math.sin(phase),
        turn: 16 + 12 * Math.cos(phase),
        knee: 82 + 21 * Math.sin(phase + 0.8),
        // Kept within the dorsiflexion an unloaded ankle takes (20 degrees).
        ankle: 6 + 14 * Math.cos(phase - 0.5),
      };
    }
    // The throwing arm cocked with the ball held up by the ear: the upper arm
    // out to the side, the elbow bent near a right angle and the shoulder
    // turned out a quarter turn, the late-cocking position of an overhead
    // throw (Fleisig et al. 1995, Am J Sports Med 23:233), so the forearm
    // stands up from the elbow. Without the turn the forearm lay level at the
    // elbow's height, which held the ball under the surface.
    const cocked: IAutoMovieMotionHumanExerciseKey.ILimb = {
      shoulder: -10,
      raise: 95,
      elbow: 82,
      twist: 90,
    };
    const tuck: IAutoMovieMotionHumanPosture = keyed(
      exercise(
        { yaw: -handed * 8, spine: [-8, 0, -handed * 18], neck: -8 },
        { shoulder: 30, raise: 65, elbow: 55 },
        side === "left" && attack ? cocked : {},
        side === "right" && attack ? cocked : {},
      ),
    );
    // A passer holds the ball out of the water from the first instant, on its
    // cocked throwing arm, while the other hand sculls: a shot's preparation
    // lifts the ball out of the water before the backswing (swimswam.com,
    // "The Biomechanics of a Water Polo Shot"), a player picks the ball up
    // from underneath (swimoutlet.com, "How to Throw a Water Polo Ball"), and
    // a ball held under water is a foul (Water Polo Canada, "Water Polo Basic
    // Rules", ordinary fouls: "hold the ball under water when tackled"). The
    // stance's sculling arm, under the surface, holds no ball. The elbow
    // leaves the water as the kick lifts the body into the throw (`rise`).
    const hold: IAutoMovieMotionHumanPosture = attack
      ? keyed(
          exercise(
            { neck: -5 },
            stance,
            side === "left" ? cocked : {},
            side === "right" ? cocked : {},
          ),
        )
      : base;
    const attackArm: IAutoMovieMotionHumanExerciseKey.ILimb = {
      shoulder: 132,
      raise: 24,
      elbow: 17,
      wrist: 17,
    };
    const blockArm: IAutoMovieMotionHumanExerciseKey.ILimb = {
      shoulder: 140,
      // A keeper's two raised arms block overhead: at this flexion a
      // raise carries each arm across the head into the other, so none is
      // taken. A defender's blocking arm rises on its own side, spread out
      // from the head: past 90° of flexion an outward spread is a negative
      // raise. At 30° its palm stands 0.2 m outside the shoulder and 0.5 m
      // above it on the stock body; a positive raise put the hand beyond
      // the other shoulder, facing the water (provisional).
      raise: keeper ? 0 : -30,
      elbow: keeper ? 15 : 20,
      wrist: -10,
    };
    const reach: IAutoMovieMotionHumanPosture = keyed(
      exercise(
        {
          yaw: attack ? handed * 9 : 0,
          spine: [attack ? 9 : -5, 0, attack ? handed * 16 : 0],
          neck: -8,
        },
        { shoulder: 35, raise: 66, elbow: 56 },
        side === "left" || keeper ? (attack ? attackArm : blockArm) : {},
        side === "right" || keeper ? (attack ? attackArm : blockArm) : {},
      ),
    );
    const a: ReturnType<typeof AquaticPosture.blend> = AquaticPosture.blend(
      body,
      hold,
      tuck,
    );
    const b: ReturnType<typeof AquaticPosture.blend> = AquaticPosture.blend(
      body,
      tuck,
      reach,
    );
    const c: ReturnType<typeof AquaticPosture.blend> = AquaticPosture.blend(
      body,
      reach,
      base,
    );

    const along: ReturnType<typeof AquaticPosture.prepareAlong> =
      AquaticPosture.prepareAlong(entry.posture);
    // The posture by time, held to the end of the action (`limit`).
    function preparePosture(
      limit: number,
    ): (t: number) => IAutoMovieMotionHumanPosture {
      return (t: number): IAutoMovieMotionHumanPosture => {
        t = Math.max(0, Math.min(limit, t));
        const u: number = Math.PI * 2 * (t / 0.92 + phaseOffset);
        const upper: IAutoMovieMotionHumanPosture =
          t < draw
            ? a(t / draw)
            : t <= release
              ? b((t - draw) / intoThrow)
              : c((t - release) / outOfThrow);
        const legs: IAutoMovieMotionHumanPosture["joints"] = exercise(
          {},
          {},
          kick(u),
          kick(u + Math.PI),
        ).joints;
        const rise: number =
          t < draw ? 0 : Math.sin(Math.PI * Math.min(1, (t - draw) / 0.7)) ** 2;
        return {
          ...upper,
          root: along(
            attack ? 0.24 * share(Math.min(1, t / minimum)) : 0,
            mouthHeight + riseHeight * rise + 0.012 * Math.cos(2 * u),
          ),
          joints: {
            ...upper.joints,
            leftUpperLeg: legs.leftUpperLeg,
            rightUpperLeg: legs.rightUpperLeg,
            leftLowerLeg: legs.leftLowerLeg,
            rightLowerLeg: legs.rightLowerLeg,
            leftFoot: legs.leftFoot,
            rightFoot: legs.rightFoot,
          },
        };
      };
    }

    // The ball's flight from the release, and the action's duration it sets.
    function flight(prop: string): IFlight {
      const preview: ReturnType<typeof preparePosture> =
        preparePosture(minimum);
      const readGrip = prepareHumanGripFrame(body, { side });
      const resolve = prepareResolveHumanPosture(body);
      const socketBone =
        body.surfaces.sockets[side === "left" ? "gripLeft" : "gripRight"].bone;
      const bonesOf = preparePoseBones(body, [socketBone]);
      function grip(t: number): IAutoMovieRigidTransform {
        return readGrip(bonesOf(resolve(preview(t)).pose));
      }
      const ballProp: ReturnType<typeof context.prop> = context.prop(prop);
      // A round grip whose aperture is the ball's diameter, centred on the
      // model origin, declares the collision sphere the flight owner and the
      // goal rule read. There the origin is the centre, so the aimed origin
      // and the sphere's centre take the same path. A ball modelled from
      // another origin keeps the point flight its aim describes.
      const socket: IAutoMovieAffordance | undefined =
        ballProp.prop.affordances?.find(
          (site: IAutoMovieAffordance): boolean =>
            site.id === "grip" &&
            site.kind === "handle" &&
            site.symmetry === "round" &&
            (site.aperture ?? 0) > 0 &&
            AutoMovieEngineVector3.length(site.frame.translation) === 0,
        );
      // The flight is timed from where the ball leaves: the grip at the
      // release, so the aim's speed is the throw's own from the hand. Carried
      // instead from the law's own grip at the action's start, it read the
      // ball's offset from a hand the ball was never in (the hand a catch
      // hands it from is another), 0.3 to 0.6 m from the displayed release,
      // and timed the flight longer than the throw's speed gives.
      const point: IAutoMovieVector3 = grip(release).position;
      const target: IAutoMovieVector3 | undefined = params.at;
      const velocity: IAutoMovieVector3 | undefined =
        target === undefined
          ? undefined
          : throwObjectLaunch.prepareAimed(24)(point, target);
      if (target === undefined || velocity === undefined)
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: "at",
          value: target ?? null,
          feasible: null,
          reason:
            "a held water polo ball needs a reachable flight target below the release ray",
          fix: "give a downrange world point for the pass or shot",
        });
      const flightSeconds: number =
        Math.hypot(target.x - point.x, target.z - point.z) /
        Math.hypot(velocity.x, velocity.z);

      // The flight owner sees the carried prop's displayed release after
      // composition. Use the planned arc to choose flight time, then aim
      // from that authoritative origin instead of mixing two release frames.
      return {
        duration: Math.max(minimum, release + flightSeconds + 0.12),
        launches: [
          {
            prop,
            time: release,
            point,
            velocity,
            ...(socket?.aperture === undefined
              ? {}
              : {
                  sphere: {
                    centre: socket.frame.translation,
                    radius: socket.aperture / 2,
                  },
                }),
            ...(ballProp.prop.body?.drag === undefined
              ? { aim: { point: target, duration: flightSeconds } }
              : {}),
          },
        ],
      };
    }
    const { duration, launches }: IFlight =
      attack && params.prop !== undefined
        ? flight(params.prop)
        : { duration: minimum, launches: [] };
    const posture: ReturnType<typeof preparePosture> = preparePosture(duration);
    const contacts: IAutoMovieMotionHumanContactWindow[] = attack
      ? throwObjectLaunch.held(params.prop, side, release / duration)
      : [];
    return {
      end: duration,
      ...(!attack
        ? { yields: ["leftArm", "leftHand", "rightArm", "rightHand"] }
        : {}),
      events: [
        { name: "support", time: 0 },
        { name: attack ? "draw" : "raise", time: draw },
        { name: attack ? "release" : "block", time: release },
        { name: "recover", time: relax },
        { name: "relax", time: duration },
      ],
      contacts,
      launches,
      posture,
    };
  }

  /*
   * The ball's flight and the duration it sets.
   */
  interface IFlight {
    /*
     * Seconds of the action: the release and the flight's own time at least.
     */
    duration: number;

    /*
     * The props set flying.
     */
    launches: IAutoMovieMotionPropLaunch[];
  }
}
