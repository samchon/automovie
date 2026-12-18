import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanStageProp,
} from "@automovie/interface";

import { AutoMovieMotionHumanStep } from "../../primitives/human/authoring/foot/AutoMovieMotionHumanStep";
import { AutoMovieMotionHumanGrip } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanTrunk } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanDominance } from "../../primitives/human/authoring/variation/AutoMovieMotionHumanDominance";
import { actWithHand } from "../guard-pose/actWithHand";
import { performLayered } from "../layered-action/performLayered";
import { readBladeCuts } from "../striking-blade/readBladeCuts";
import { STAGE_PROP_BEATS } from "./STAGE_PROP_BEATS";
import type { IStagePropBeat } from "./IStagePropBeat";

/** The beat's preparation, its pass through the places, its accent and return. */
const SHARES = { prepare: 0.19, pass: 0.57, accent: 0.06, back: 0.18 } as const;

/** Show a held prop through an authored screen beat, the accent at `stroke`. */
export function playStageProp(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStageProp>,
): ReturnType<typeof performLayered> {
  const p: IAutoMovieMotionHumanStageProp = context.params;
  const beat: IStagePropBeat = STAGE_PROP_BEATS[p.beat];
  const hand = p.hand ?? ({ type: "dominant", limb: "hand" } as const);
  const mark: string = p.mark ?? beat.mark;
  const whole: number = p.duration ?? beat.duration;
  function part(
    of: IAutoMovieMotionHumanPhases.Length,
    share: number,
  ): IAutoMovieMotionHumanPhases.Length {
    return { type: "part", of, share };
  }
  return performLayered(context, {
    decisive: "stroke",
    interrupts: readBladeCuts("stroke"),
    timing: {
      phases: [
        { name: "prepare", length: part(whole, SHARES.prepare), event: false },
        { name: "strokeStart", length: part(whole, SHARES.pass) },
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
      actWithHand(hand, (side: AutoMovieHumanSide) =>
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
      ),
    ],
    limbs: [
      actWithHand(hand, (side: AutoMovieHumanSide) =>
        AutoMovieMotionHumanReach.arm({
          side,
          stages: [
            {
              type: "course",
              effector: {
                type: "held",
                prop: p.prop,
                axis: { from: "grip", to: mark },
                along: 0,
              },
              of: { type: "link", link: `${side}UpperArm` },
              axes: "heading",
              unit: { shares: { upperArm: 1, forearm: 1 } },
              // The beats are stated for the left side.
              place: beat.grip,
              forward: beat.axis,
              up: beat.roll,
              mirrored: side !== "left",
              start: "strokeStart",
              end: "stroke",
            },
            ...(p.at === undefined
              ? []
              : [
                  {
                    type: "goal" as const,
                    goal: {
                      effector: {
                        type: "held" as const,
                        prop: p.prop,
                        site: mark,
                      },
                      target: {
                        type: "world" as const,
                        transform: {
                          position: p.at,
                          rotation: { x: 0, y: 0, z: 0, w: 1 },
                        },
                      },
                    },
                    start: "stroke",
                    end: "strokeEnd",
                  },
                ]),
          ],
          start: "prepare",
          back: "end",
        }),
      ),
      ...(p.support === undefined
        ? []
        : [
            actWithHand(hand, (side: AutoMovieHumanSide) =>
              AutoMovieMotionHumanGrip.on({
                target: { type: "site", entity: p.prop, site: p.support! },
                side: AutoMovieMotionHumanDominance.other(side),
                start: "start",
                time: "prepare",
              }),
            ),
          ]),
    ],
  });
}
