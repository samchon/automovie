import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionPerformance,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
} from "@automovie/motions";

import { sdkBody } from "../../fixtures/e2e-template-sdk/internal/sdkBody";

/**
 * Bind identical source in the host and in the independent browser session.
 *
 * @todo Waits for the archive of sampled performances to go. The archive of a staged
 *   motion, `motion-tracks/staging.ts` and `readMotionStaging`, already stands beside it.
 *   Then this, `motion-tracks/track.ts` and `readMotionArchive` go with it.
 */
export function archivePerformance(): IAutoMovieMotionPerformance {
  const location: IAutoMovieCompilerLocation = {
    file: "archivePerformance.ts",
    line: 12,
    column: 3,
  };
  const frame = (x: number): IAutoMovieRigidTransform => ({
    position: { x, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  });
  const hold = (
    id: string,
    x: number,
    start: number,
    end: number,
  ): IAutoMovieMotionPerformance.IAction => ({
    id,
    location,
    bindings: [],
    program: {
      type: "program",
      id: "hold-" + id,
      location,
      parameters: [
        { type: "seconds", name: "start", clock: "film", default: start },
        { type: "seconds", name: "end", clock: "film", default: end },
      ],
      commands: [
        {
          id: "pose",
          location,
          type: "hold",
          start: "start",
          end: "end",
          constant: {
            type: "transform",
            value: frame(x),
            channel: {
              type: "transform",
              entity: "ball",
              name: "root",
              fromFrame: "ball",
              toFrame: "world",
            },
          },
        },
      ],
      outputs: ["pose"],
    },
  });
  return {
    type: "performance", id: "archive", location,
    performers: [{
      id: "actor", location, seed: "archive",
      source: { type: "spawn", subject: sdkBody("archive-body"), frame: frame(0) },
      profile: { proficiency: { type: "level", level: "trained" } },
      actions: AutoMovieMotionHumanChain.subject("actor").play({
        id: "stand", location, ...AutoMovieMotionHumanEveryday.stand({ hold: 1 }),
      }).actions,
    }, {
      id: "ball", location,
      source: {
        type: "spawn", frame: frame(-1),
        subject: {
          type: "model", id: "sphere", name: "Ball", location,
          draw: { family: "ball", units: {} },
          parts: [{ id: "root", shape: { type: "sphere", radius: 0.1 } }],
          physics: { mass: 1, material: "rubber" },
        },
      },
      actions: [hold("left", -1, 0, 0.5), hold("right", 1, 0.5, 1)],
    }],
  };
}
