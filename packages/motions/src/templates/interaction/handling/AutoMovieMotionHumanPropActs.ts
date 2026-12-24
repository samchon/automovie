import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanInterruptRow,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanPushPull,
  IAutoMovieMotionHumanRelease,
  IAutoMovieMotionHumanWalkParams,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody as Custody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanBase as Base } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanTrunk as Trunk } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";

/** Open a hand, move a load or press it in place. */
export namespace AutoMovieMotionHumanPropActs {
  export interface IRelease extends IAutoMovieMotionHumanRelease.IParams {
    hand: AutoMovieHumanSide;
    /** Seconds before the grip opens. */
    before: number;
    /** Seconds of continued performance after release. */
    after: number;
  }

  /** A held object inherits hand velocity. A launcher adds speed along the projectile's own line. */
  export function release(
    { hand, prop, launch, before, after }: IRelease,
  ): IAutoMovieMotionHumanPlay {
    const parts: IAutoMovieMotionHumanOperand<string>[] = [];
    if (prop !== undefined || launch === undefined)
      parts.push(Custody.prepareLaunch({
        ...(prop === undefined ? {} : { prop }),
        sides: [hand], time: "open", aim: { type: "inherit" },
      }));
    if (launch !== undefined)
      parts.push(Custody.loose({ ...launch, side: hand, time: "open" }));
    return {
      name: "release",
      law: {
        type: "human",
        timing: { type: "input" },
        base: Base.entered(),
        parts: [{ type: "inputs", name: "release", over: ["base"] }],
        policy: { decisive: "open" },
      },
      binding: {
        timing: {
          phases: [
            { name: "before", length: before, event: false, fixed: true },
            { name: "open", length: after, fixed: true },
          ],
        },
        groups: { release: parts },
      },
    };
  }

  /**
   * Handle forces of cart pushing and pulling, newtons, at the three levels
   * measured by Lett and McGill (2006), Ergonomics 49(9), 895-908.
   */
  export const FORCES = { LIGHT: 45.5, MODERATE: 222.5, HEAVY: 400.5 } as const;

  /** The clock to enter pressure and recover from it, in seconds. */
  export type IPushPull = {
    set: number;
    recover: number;
    blend?: number;
  } & (IAutoMovieMotionHumanPushPull.IPress | (IAutoMovieMotionHumanPushPull.ITravel & {
    steps: IAutoMovieMotionHumanWalkParams.ISteps;
  }));

  /**
   * Work against a load with both hands, on the way or on the spot.
   *
   * The body leans by the force to its own weight, into a load that is pushed or dragged
   * and away from one that is pulled. The steps are the author's, so a heavy load goes
   * as slowly as they say.
   *
   * @todo Waits for steps that follow from a load. Then the length and the period of
   *   `steps` may be left out, and the force and the body decide them. The lean then takes
   *   the height of the handles too: it answers a force at the height of the middle of the
   *   body until then.
   */
  export function pushPull(p: IPushPull): IAutoMovieMotionHumanPlay {
    const start = p.moves === false ? "press" : "roll";
    const route = p.moves === false
      ? undefined
      : Base.travel({
          target: {
            type: "world",
            transform: { position: p.to, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          },
          facing: p.way === "pull" ? "entry" : "path",
          arrivalFacing: p.way === "pull" ? "entry" : "path",
          steps: p.steps,
          start,
          end: "release",
        });
    const cut: IAutoMovieMotionHumanInterruptRow = {
      window: { start: "release", end: 1 },
      kind: "inertialize",
      entry: 0,
      ...(p.blend === undefined ? {} : { blend: p.blend }),
    };
    return {
      name: "pushPull",
      law: {
        type: "human",
        timing: { type: "input" },
        base: route === undefined
          ? Base.enteredStanding()
          : { type: "input", name: "travel", operation: "travel" },
        parts: [
          {
            type: "input",
            name: "lean",
            operation: "trunkLean",
            over: ["base"],
          },
          {
            type: "input",
            name: "load",
            operation: "custodyPush",
            over: ["base", "lean"],
          },
        ],
        policy: { decisive: p.moves === false ? "press" : "release" },
      },
      binding: {
        timing: {
          phases: [
            { name: "set", length: p.set, fixed: true, event: false },
            {
              name: start,
              fixed: true,
              length: p.moves === false
                ? p.duration
                : {
                    type: "operation",
                    operation: { type: "input", name: "travel" },
                  },
            },
            { name: "release", length: p.recover, fixed: true },
          ],
        },
        operands: {
          ...(route === undefined ? {} : { travel: route }),
          lean: Trunk.lean<string>({
            start: "start",
            end: "end",
            rise: { start: "start", end: start },
            fall: { start: "release", end: "end" },
            toward: { type: "heading", azimuth: p.way === "pull" ? 180 : 0 },
            angle: { type: "force", newtons: p.force, share: 1 },
            share: "ankles",
          }),
          load: Custody.push({
            carrier: p.prop,
            direction: p.way,
            handles: [
              { side: "left", site: p.left ?? "left" },
              { side: "right", site: p.right ?? "right" },
            ],
            resistance: { type: "force", newtons: p.force },
            contact: p.moves === false ? "palm" : "grip",
            set: "start",
            start,
            end: "release",
            release: "release",
          }),
        },
        ...(p.blend === undefined ? {} : { interrupts: { any: [cut] } }),
      },
    };
  }
}
