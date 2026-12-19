import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorHand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanTraceCircle,
  IAutoMovieMotionHumanWipe,
} from "@automovie/interface";

import { AutoMovieMotionHumanBalance } from "../../primitives/human/authoring/balance/AutoMovieMotionHumanBalance";
import { AutoMovieMotionHumanTrace } from "../../primitives/human/authoring/contact/AutoMovieMotionHumanTrace";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import type { ILayeredAction } from "../layered-action/ILayeredAction";
import type { performLayered } from "../layered-action/performLayered";
import { performSided } from "../layered-action/performSided";
import { declareHumanTargetFrame } from "../reference-frames/declareHumanTargetFrame";

type Instant = "start" | "reach" | "strokeStart" | "strokeEnd" | "end";

/** Lay the palm on a surface, take it round in circles and return it. */
export function wipeSurface(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanWipe.IParams>,
): ReturnType<typeof performLayered> {
  const p: IAutoMovieMotionHumanWipe.IParams = context.params;
  return performSided<Instant>(context, p.hand ?? { type: "dominant", limb: "hand" }, (side) => wipe(p, side));
}

/** Wipe with the palm of one hand. */
function wipe(p: IAutoMovieMotionHumanWipe.IParams, side: AutoMovieHumanSide): ILayeredAction<Instant> {
  const palm: IAutoMovieMotionHumanEffectorHand = {
    type: "hand",
    side,
    surface: "palm",
  };
  const on: IAutoMovieMotionFrameTarget = declareHumanTargetFrame(p.on);
  // Level, the fingers halfway between straight out and across the body.
  const frame: IAutoMovieMotionFrameTargetProportional = {
    type: "proportional",
    of: on,
    axes: "heading",
    toward: {
      type: "site",
      site: side === "left" ? "shoulderLeft" : "shoulderRight",
    },
    facing: {
      z: { x: side === "left" ? 1 : -1, y: 0, z: -1 },
      y: { x: 0, y: 1, z: 0 },
    },
  };
  const path: IAutoMovieMotionHumanTraceCircle = {
    type: "circle",
    radius: {
      shares: { forearm: 1 },
      factor: { type: "default", key: "wipe.radiusShare" },
    },
    start: "near",
    turns: p.count ?? { type: "default", key: "wipe.count" },
  };
  const transport: IAutoMovieMotionHumanPhases.Length = {
    type: "transport",
    reach: AutoMovieMotionHumanReach.travel({
      limb: `${side}Arm`,
      side,
      target: frame,
      effector: palm,
    }),
  };

  return {
    interrupts: defineHumanCuts({
      rows: (["stand", "walk", "operate"] as const).map((target) => ({
        target,
        window: "fromRelax",
        blend: "deliberate",
      })),
    }),
    timing: {
      phases: [
        { name: "reach", length: transport, event: false },
        {
          name: "strokeStart",
          length: AutoMovieMotionHumanTrace.length(
            AutoMovieMotionHumanTrace.along<Instant>({
              effector: palm,
              path,
              frame,
              speed: { type: "default", key: "repeat.speed" },
              start: "strokeStart",
              end: "strokeEnd",
            }),
          ),
        },
        { name: "strokeEnd", length: transport },
      ],
      names: { strokeStart: "ready", strokeEnd: "relax" },
      ...(p.manner === undefined ? {} : { manner: p.manner }),
    },
    body:
      p.balance === undefined
        ? []
        : [
            AutoMovieMotionHumanBalance.keep<Instant>({
              by: p.balance.by ?? "hips",
              ...(p.balance.weight === undefined
                ? {}
                : { weight: p.balance.weight }),
              ...(p.balance.ramp === undefined ? {} : { ramp: p.balance.ramp }),
              start: "strokeStart",
              end: "strokeEnd",
              ...(p.balance.from === undefined ? {} : { from: p.balance.from }),
              ...(p.balance.to === undefined ? {} : { to: p.balance.to }),
            }),
          ],
    limbs: [
      AutoMovieMotionHumanReach.arm<Instant>({
        side,
        stages: [
          {
            type: "trace",
            path,
            frame,
            effector: palm,
            align: "contact",
            contact: { type: "slab", normal: { x: 0, y: 1, z: 0 }, of: on },
            start: "strokeStart",
            end: "strokeEnd",
          },
        ],
        back: "end",
        elbow: { type: "strain" },
        recourse: ["lean"],
        shape: "flat",
      }),
    ],
  };
}
