import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetOffset,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanDriveKeys,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanTemplateParams,
  IAutoMoviePropRef,
} from "@automovie/interface";

import { heldDrive } from "../../../internal/play/heldDrive";
import { drivenBeat } from "../../../internal/work/drivenBeat";
import { handWay } from "../../../internal/work/handWay";
import { workPlay } from "../../../internal/work/workPlay";
import { AutoMovieMotionHumanCustody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanMechanism } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanMechanism";
import { AutoMovieMotionHumanLook } from "../../../primitives/human/authoring/gaze/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanTrunk } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";

/**
 * Work the gear of a film crew: a clapperboard, a microphone on a boom pole and a
 * camera on a tripod.
 *
 * The clapperboard is in the hand as the act opens, and the camera operator stands behind
 * the rig.
 */
export namespace AutoMovieMotionHumanProduction {
  /** The parameters of {@link operateFilmGear}. */
  export type IGear = IClap | IBoom | ICamera;

  type Route = Omit<Parameters<typeof AutoMovieMotionHumanBase.travel<string>>[0], "start" | "end" | "armSwing">;

  /** Show the slate to the lens, clap it once and leave the frame. */
  export interface IClap extends IAutoMovieMotionHumanTemplateParams {
    readonly type: "clapperboard";

    /** The slate, held by `slateGrip`. */
    readonly slate: IAutoMoviePropRef<"slateGrip" | "stickGrip" | "hinge">;

    /** The hand that works the stick. The other one holds the slate. */
    readonly hand: AutoMovieHumanSide;

    /** Where the foot of the slate is while it is shown, +Y up along it and +Z out of its face. */
    readonly shown: IAutoMovieMotionFrameTarget;

    /** Degrees the stick is lifted. */
    readonly open: number;

    readonly seconds: {
      /**
       * To where it is shown.
       *
       * @exclusiveMinimum 0
       */
      readonly raise: number;

      /**
       * To the stick; the performer's `style.transport` when absent.
       *
       * @exclusiveMinimum 0
       */
      readonly reach?: number;

      /**
       * Of the lift.
       *
       * @exclusiveMinimum 0
       */
      readonly lift: number;

      /**
       * It stays open, for the words on it to be read.
       *
       * @exclusiveMinimum 0
       */
      readonly ready: number;

      /**
       * Of the snap.
       *
       * @exclusiveMinimum 0
       */
      readonly snap: number;

      /**
       * It stays shut before the lens.
       *
       * @exclusiveMinimum 0
       */
      readonly pause: number;

      /**
       * Until both hands are down again.
       *
       * @exclusiveMinimum 0
       */
      readonly lower: number;
    };

    /**
     * The way out of the frame, once the hands are down. Its `gait` can lower the body
     * under the lens. The performer stays when absent.
     */
    readonly exit?: Route;
  }

  /** Hold a microphone over a talk on a pole in both hands and turn it to who speaks. */
  export interface IBoom extends IAutoMovieMotionHumanTemplateParams {
    readonly type: "boomMic";

    /** The pole, +X from its lower grip to the microphone. */
    readonly boom: IAutoMoviePropRef<"lowerGrip" | "upperGrip">;

    /** The hand at the lower end. */
    readonly hand: AutoMovieHumanSide;

    /** On the spot for as many seconds, or on a walk that decides how long it takes. */
    readonly on: { readonly type: "stand"; readonly seconds: number } | { readonly type: "walk"; readonly route: Route };

    /**
     * Who the microphone is turned to, in order. The shares of all of them add up to 1.
     *
     * @minItems 1
     */
    readonly aims: readonly IBoomAim[];

    /**
     * Seconds to a pole that lies free, before the talk begins; both hands hold it as the
     * act opens when absent.
     *
     * @exclusiveMinimum 0
     */
    readonly reach?: number;
  }

  /** The pole turned to one speaker. */
  export interface IBoomAim {
    /** The instant the microphone points there. */
    readonly name: string;

    /** Where the middle of the pole is, such as over the performer's head. */
    readonly pole: IAutoMovieMotionFrameTarget;

    /** What the far end points at. */
    readonly toward: IAutoMovieMotionFrameTarget;

    /**
     * The share of the talk it takes to get there.
     *
     * @exclusiveMinimum 0
     * @maximum 1
     */
    readonly way: number;

    /**
     * The share it stays there; it goes straight on when absent, except for the last one,
     * which is reached as the act ends.
     *
     * @exclusiveMinimum 0
     * @exclusiveMaximum 1
     */
    readonly stay?: number;
  }

  /** Follow a scene through the viewfinder: swing the camera by its bar and pull the focus. */
  export interface ICamera extends IAutoMovieMotionHumanTemplateParams {
    readonly type: "tripodCamera";

    readonly rig: IAutoMoviePropRef<"panHandle" | "focusGrip" | "viewfinder" | "pan" | "tilt" | "focusRing">;

    /** The hand on the bar. The other one turns the ring. */
    readonly hand: AutoMovieHumanSide;

    /** Where the forehead is held, against +Y, such as over the viewfinder. */
    readonly brow: IAutoMovieMotionFrameTarget;

    /** The bend that brings the eye down to it: degrees of the knees and of the trunk ahead. The legs stay as they are when absent. */
    readonly bend?: { readonly knees: number; readonly pitch: number };

    /**
     * The moves in order.
     *
     * @minItems 1
     */
    readonly moves: readonly ICameraMove[];

    readonly seconds: {
      /**
       * To the bar and the ring; the performer's `style.transport` to the bar when absent.
       *
       * @exclusiveMinimum 0
       */
      readonly reach?: number;

      /**
       * Until both hands are back and the body upright.
       *
       * @exclusiveMinimum 0
       */
      readonly withdraw: number;
    };
  }

  /** Where the camera and the ring are after a move, in degrees from where they stood as the act was entered. */
  export interface ICameraMove {
    /** The instant they are there. They leave at `<name>Left`. */
    readonly name: string;

    /** Of the camera about the upright, positive to its left. */
    readonly pan: number;

    /** Of the camera, positive down. */
    readonly tilt: number;

    /** Of the focus ring. */
    readonly focus: number;

    /**
     * Seconds of the move.
     *
     * @exclusiveMinimum 0
     */
    readonly seconds: number;

    /**
     * Seconds the frame stands.
     *
     * @exclusiveMinimum 0
     */
    readonly hold: number;
  }

  /**
   * Clap a slate, boom a talk or operate a camera.
   *
   * A slate publishes `shown`, `stickHeld`, `opened`, `clap` as the stick is shut, which a
   * sound cue can pin, `stickLeft` and, before a way out, `lowered`. A pole and a camera
   * publish the names of their aims and moves, and a pole that is taken `poleTaken`. A camera is held from `held` to `released`.
   *
   * @param props The gear, what is done with it and the paces.
   * @returns The play. A slate and a pole stay in the hands.
   */
  export function operateFilmGear(props: IGear): IAutoMovieMotionHumanPlay {
    switch (props.type) {
      case "clapperboard":
        return clapped(props);
      case "boomMic":
        return boomed(props);
      case "tripodCamera":
        return filmed(props);
    }
  }

  function clapped(props: IClap): IAutoMovieMotionHumanPlay {
    const { slate, hand, shown, open, seconds, exit, manner } = props;
    const { raise, reach, lift, ready, snap, pause, lower } = seconds;
    const down: string = exit === undefined ? "end" : "lowered";
    const base = exit === undefined
      ? AutoMovieMotionHumanBase.stand<string>()
      : AutoMovieMotionHumanBase.travel<string>({ ...exit, armSwing: 0, start: down, end: "end" });
    return workPlay({
      name: "operateFilmGear", decisive: "clap", base, ...(manner === undefined ? {} : { manner }),
      beats: [
        { phases: [{ name: "start", length: raise }], operations: [] },
        drivenBeat({
          name: "stick", prop: slate, articulation: "hinge", handle: "stickGrip", hand, ...(reach === undefined ? {} : { reach }),
          travels: [
            { name: "opened", travel: open, seconds: lift, hold: ready },
            { name: "clap", travel: "rest", seconds: snap, hold: pause },
          ],
          settle: pause, withdraw: lower,
        }, "shown", down),
        {
          phases: base.type === "travel" ? [{ name: down, length: AutoMovieMotionHumanBase.route(base) }] : [],
          operations: [
            AutoMovieMotionHumanReach.arm<string>({
              side: AutoMovieMotionHumanSide.other(hand), start: "start", back: down,
              stages: [{
                type: "goal", start: "shown", end: "stickLeft", goal: { effector: { type: "held", prop: slate }, target: shown, align: "frame" },
              }],
            }),
            AutoMovieMotionHumanLook.at<string>({
              target: { type: "site", entity: slate, site: "stickGrip" }, recruit: "head", start: "start", end: down,
            }),
          ],
        },
      ],
    });
  }

  function boomed(props: IBoom): IAutoMovieMotionHumanPlay {
    const { boom, hand, on, aims, reach, manner } = props;
    const taken: string = reach === undefined ? "start" : "poleTaken";
    const closes = reach === undefined ? {} : { start: taken };
    const base = on.type === "stand"
      ? AutoMovieMotionHumanBase.stand<string>()
      : AutoMovieMotionHumanBase.travel<string>({ ...on.route, armSwing: 0, start: taken, end: "end" });
    const of: IAutoMovieMotionHumanPhases.Length = on.type === "stand"
      ? on.seconds
      : { type: "operation", operation: { type: "input", name: "support" } };
    const phases: IAutoMovieMotionHumanPhases.IPhase<string>[] = reach === undefined ? [] : [{ name: "start", length: reach }];
    const path: IAutoMovieMotionHumanCustody.IKey<string>[] = [{ time: taken, pose: { type: "root", entity: boom } }];
    /** The instant the way to the next aim begins. */
    let from: string = taken;
    for (const [i, aim] of aims.entries()) {
      const { name, way, stay } = aim;
      const last: boolean = i === aims.length - 1;
      const pose: IAutoMovieMotionFrameTarget = poled(aim);
      phases.push({ name: from, length: { type: "part", of, share: way } });
      if (stay === undefined) {
        from = last ? "end" : name;
        path.push({ time: from, pose });
        continue;
      }
      from = last ? "end" : `${name}Left`;
      phases.push({ name, length: { type: "part", of, share: stay } });
      path.push({ time: name, pose }, { time: from, pose });
    }
    return workPlay({
      name: "operateFilmGear", decisive: aims[0]!.stay === undefined ? "end" : aims[0]!.name, base, ...(manner === undefined ? {} : { manner }),
      beats: [{
        phases,
        operations: [
          AutoMovieMotionHumanCustody.share<string>({
            prop: boom, frame: { type: "root" }, path, ...(reach === undefined ? {} : { approach: "together" }),
            holders: [{ side: hand, site: "lowerGrip", ...closes }, { side: AutoMovieMotionHumanSide.other(hand), site: "upperGrip", ...closes }],
          }),
        ],
      }],
    });
  }

  /** The pole with its middle at a place and its far end, which is its +X, toward the speaker. */
  function poled({ pole, toward }: IBoomAim): IAutoMovieMotionFrameTargetOffset {
    return {
      type: "offset",
      of: { type: "aimed", at: pole, toward, roll: { type: "root" } },
      // A quarter turn lays the pole's +X on the +Y that is aimed.
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 } },
    };
  }

  function filmed(props: ICamera): IAutoMovieMotionHumanPlay {
    const { rig, hand, brow, bend, moves, seconds, manner } = props;
    const { reach, withdraw } = seconds;
    const bar: IAutoMovieMotionFrameTarget = { type: "site", entity: rig, site: "panHandle" };
    const window = { start: "start", time: "held", release: "released", end: "end" } as const;
    const keys = (axis: "pan" | "tilt" | "focus"): IAutoMovieMotionHumanDriveKeys<string>["keys"] => [
      { time: "held", travel: 0 },
      ...moves.flatMap((move, i) => [
        { time: move.name, travel: move[axis], stop: true as const },
        { time: i === moves.length - 1 ? "released" : `${move.name}Left`, travel: move[axis], stop: true as const },
      ]),
    ];
    const operations: IAutoMovieMotionHumanOperand<string>[] = [
      ...heldDrive({ prop: rig, articulation: "pan", handle: "panHandle", side: hand, keys: keys("pan"), ...window }),
      AutoMovieMotionHumanMechanism.drive<string>({ prop: rig, articulation: "tilt", keys: keys("tilt") }),
      ...heldDrive({ prop: rig, articulation: "focusRing", handle: "focusGrip", side: AutoMovieMotionHumanSide.other(hand), keys: keys("focus"), ...window }),
      AutoMovieMotionHumanTrunk.head<string>({
        goal: { effector: { type: "head", point: "forehead" }, target: brow, align: "contact" },
        start: "start", time: "held", holdEnd: "released", end: "end", lean: true,
      }),
      AutoMovieMotionHumanLook.at<string>({
        target: { type: "site", entity: rig, site: "viewfinder" }, recruit: "eyes", start: "start", end: "end",
      }),
    ];
    if (bend !== undefined) operations.unshift(AutoMovieMotionHumanTrunk.crouch<string>({
      depth: { type: "knee", degrees: bend.knees }, pitch: bend.pitch, start: "start", end: "end",
      rise: { start: "start", end: "held" }, fall: { start: "released", end: "end" },
    }));
    return workPlay({
      name: "operateFilmGear", decisive: moves[0]!.name, base: AutoMovieMotionHumanBase.stand<string>(), ...(manner === undefined ? {} : { manner }),
      beats: [{
        phases: [
          handWay({ name: "start", side: hand, to: bar, ...(reach === undefined ? {} : { seconds: reach }) }),
          ...moves.flatMap((move, i): readonly IAutoMovieMotionHumanPhases.IPhase<string>[] => [
            { name: i === 0 ? "held" : `${moves[i - 1]!.name}Left`, length: move.seconds }, { name: move.name, length: move.hold },
          ]),
          { name: "released", length: withdraw },
        ],
        operations,
      }],
    });
  }
}
