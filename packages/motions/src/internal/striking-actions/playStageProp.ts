import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanStageProp,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanStep } from "../../primitives/human/authoring/foot/AutoMovieMotionHumanStep";
import { AutoMovieMotionHumanGrip } from "../../primitives/human/authoring/hand/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanTrunk } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanDominance } from "../../primitives/human/authoring/variation/AutoMovieMotionHumanDominance";
import { performLayered } from "../layered-action/performLayered";
import { readBladeCuts } from "../striking-blade/readBladeCuts";
import {
  STAGE_PROP_BEATS,
  type IStagePropBeat,
  type IStagePropKey,
} from "./STAGE_PROP_BEATS";

/** The beat's preparation, its pass through the places, its accent and return. */
const SHARES = { prepare: 0.19, pass: 0.57, accent: 0.06, back: 0.18 } as const;

/** Show a held prop through an authored screen beat, the accent at `stroke`. */
export function playStageProp(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStageProp>,
): ReturnType<typeof performLayered> {
  const p: IAutoMovieMotionHumanStageProp = context.params;
  const beat: IStagePropBeat = STAGE_PROP_BEATS[p.beat];
  const side: AutoMovieHumanSide = AutoMovieMotionHumanDominance.hand(
    context,
    p.hand,
  );
  const mark: string = p.mark ?? beat.mark;
  const whole: number = p.duration ?? beat.duration;
  const shoulder: IAutoMovieMotionFrameTarget = {
    type: "link",
    link: `${side}UpperArm`,
  };
  const last: number = beat.keys.length - 1;
  function part(
    of: IAutoMovieMotionHumanPhases.Length,
    share: number,
  ): IAutoMovieMotionHumanPhases.Length {
    return { type: "part", of, share };
  }
  function world(v: IAutoMovieVector3): IAutoMovieVector3 {
    return side === "left" ? v : { ...v, x: -v.x };
  }
  function goal({ grip, axis, roll }: IStagePropKey): IAutoMovieMotionHumanEffectorGoal {
    const place: IAutoMovieVector3 = world(grip);
    return {
      effector: {
        type: "held",
        prop: p.prop,
        axis: { from: "grip", to: mark },
        along: 0,
      },
      target: {
        type: "proportional",
        of: { type: "root" },
        axes: "heading",
        x: { from: shoulder, shares: { upperArm: place.x, forearm: place.x } },
        y: { from: shoulder, shares: { upperArm: place.y, forearm: place.y } },
        z: { from: shoulder, shares: { upperArm: place.z, forearm: place.z } },
        facing: { z: world(axis), y: world(roll) },
      },
      align: "frame",
    };
  }
  const instants: readonly string[] = beat.keys.map((_, index) =>
    index === last ? "stroke" : index === 0 ? "strokeStart" : `pass${index}`,
  );
  return performLayered<string>(context, {
    decisive: "stroke",
    interrupts: readBladeCuts("stroke"),
    timing: {
      phases: [
        { name: "prepare", length: part(whole, SHARES.prepare), event: false },
        ...instants.slice(0, last).map((name) => ({
          name,
          length: part(part(whole, SHARES.pass), 1 / last),
          event: name === "strokeStart",
        })),
        { name: "stroke", length: part(whole, SHARES.accent) },
        { name: "strokeEnd", length: part(whole, SHARES.back) },
      ],
    },
    body: [
      ...(beat.steps && p.at === undefined
        ? [
            AutoMovieMotionHumanStep.shuffle({
              travel: { type: "stance", direction: "forward" },
              start: "prepare",
              end: "strokeStart",
              follow: { type: "step", start: "strokeStart", end: "stroke" },
            }),
          ]
        : []),
      AutoMovieMotionHumanTrunk.turn({
        by: {
          type: "yaw",
          degrees: side === "left" ? beat.turn : -beat.turn,
        },
        start: "prepare",
        end: "end",
        rise: { start: "prepare", end: "stroke" },
        fall: { start: "strokeEnd", end: "end" },
      }),
    ],
    limbs: [
      AutoMovieMotionHumanReach.arm({
        side,
        stages: beat.keys.map((each, index) => ({
          type: "goal",
          goal:
            index === last && p.at !== undefined
              ? {
                  effector: { type: "held", prop: p.prop, site: mark },
                  target: {
                    type: "world",
                    transform: {
                      position: p.at,
                      rotation: { x: 0, y: 0, z: 0, w: 1 },
                    },
                  },
                }
              : goal(each),
          start: instants[index]!,
          ...(index === last ? { end: "strokeEnd" } : {}),
        })),
        start: "prepare",
        back: "end",
      }),
      ...(p.support === undefined
        ? []
        : [
            AutoMovieMotionHumanGrip.on({
              target: { type: "site", entity: p.prop, site: p.support },
              side: AutoMovieMotionHumanDominance.other(side),
              start: "start",
              time: "prepare",
            }),
          ]),
    ],
  });
}
