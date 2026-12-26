import { AutoMovieMotionAttention, AutoMovieMotionExchange, AutoMovieMotionStance } from "@automovie/motions";
import { grasp } from "../catalog/grasp";
import { FREE, type ISceneRecipe, START, frame, mark } from "../catalog/stage";

export function recipe(): ISceneRecipe {
  const hosts = ["visitor", "host"];
  const palms = hosts.map((id) => frame(id, "rightPalm"));
  const tilt = { type: "bounded", least: -20, most: 20 } as const;
  return {
    actors: [
      { id: "visitor", x: 0, z: -0.6, facing: 0 },
      { id: "host", x: 0, z: 0.6, facing: 180 },
    ],
    statements: [
      ...hosts.map((body) => AutoMovieMotionStance.step({
        id: body + "Step", body, from: START, side: "right", to: { z: 0.25 },
      })),
      ...hosts.map((body, i) => AutoMovieMotionAttention.eyes({
        id: body + "Gaze", body, from: START, arrives: 0.3,
        toward: frame(hosts[1 - i]!, "head"), lasts: null,
      })),
      AutoMovieMotionExchange.handshake({
        id: "greeting", from: mark("visitorStep/over"), arrives: 0.5,
        offers: null, receives: FREE, bearings: [], balanced: [],
        answer: {
          type: "shakes", loads: 0.18, dwell: 0.24,
          clasp: {
            a: palms[0]!,
            b: {
              type: "offset", from: palms[1]!,
              by: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 1, y: 0, z: 0, w: 0 } },
            },
            hold: { turnX: tilt, turnY: { type: "open" }, turnZ: tilt },
          },
          closes: [grasp("visitor", "host"), grasp("host", "visitor")],
          shake: {
            frames: [palms[0]!, palms[1]!], along: { x: 0, y: -1, z: 0 },
            amplitude: 0.03, period: 0.5, lasts: 1, ramp: 0.1,
          },
        },
        returns: palms.map((end) => ({
          end, target: { type: "held", frame: end, at: mark("visitorStep/over") },
          arrives: 0.45, stance: FREE,
        })),
      }),
    ],
    end: mark("greeting/end", 0.3),
    events: [
      { id: "visitorStep/plants", label: "Step in" },
      { id: "greeting/contact", label: "Palms meet" },
      { id: "greeting/closed", label: "Clasp" },
      { id: "greeting/shaken", label: "Second shake ends" },
      { id: "greeting/leaves", label: "Release" },
    ],
    camera: { eye: { x: -3.5, y: 1.45, z: 0.72 }, target: { x: 0, y: 0.98, z: 0 } },
    checks: ["Inspect each palm from both sides during the two shakes.", "Check that fingers open before the hands withdraw."],
  };
}
