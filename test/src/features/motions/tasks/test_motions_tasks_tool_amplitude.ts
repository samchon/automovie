import type { IAutoMovieVector3 } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { HumanToolWork } from "../../../../../packages/motions/src/tasks/internal/HumanToolWork";
import { useTool } from "../../../../../packages/motions/src/tasks/internal/useTool";
import { useToolCycle } from "../../../../../packages/motions/src/tasks/internal/useToolCycle";
import { vclose } from "../../internal/vclose";

/**
 * A tool stroke's skill-drawn amplitude never moves its contact.
 *
 * Scenarios:
 *
 * 1. A saw's teeth sit on the work point at the contact phase for any amplitude,
 *    and its quarter-phase excursion scales with the amplitude.
 * 2. A stir's circle ignores the amplitude, because the vessel bounds it.
 */
export function test_motions_tasks_tool_amplitude(): void {
  const pose: useTool.IWork = {
    axis: { x: 1, y: 0, z: 0 },
    grip: { x: 0, y: 1, z: 0.4 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const work: HumanToolWork.IWork = {
    on: { x: 0, y: 1, z: 0.6 },
    radius: 0.05,
  };
  function prepared(kind: "saw" | "stir"): ReturnType<typeof useToolCycle> {
    return useToolCycle({
      kind,
      turn: undefined,
      pose,
      m: { forearm: 0.28 },
      work,
      forward: { x: 0, y: 0, z: 1 },
      left: { x: 1, y: 0, z: 0 },
    });
  }
  const saw: ReturnType<typeof useToolCycle> = prepared("saw");
  function excursion(amplitude: number): IAutoMovieVector3 {
    return saw(0.25, amplitude).grip;
  }
  TestValidator.predicate(
    "the saw's contact holds and its excursion scales",
    vclose(saw(0, 1.2).grip, pose.grip, 1e-12) &&
      vclose(saw(0, 0.8).grip, pose.grip, 1e-12) &&
      vclose(excursion(1.2), { x: 0.07 * 1.2, y: 1, z: 0.4 }, 1e-12) &&
      vclose(excursion(0.8), { x: 0.07 * 0.8, y: 1, z: 0.4 }, 1e-12),
  );
  const stir: ReturnType<typeof useToolCycle> = prepared("stir");
  TestValidator.predicate(
    "the stir keeps its vessel's circle",
    vclose(stir(0.25, 1.2).grip, stir(0.25, 1).grip, 1e-12),
  );
}
