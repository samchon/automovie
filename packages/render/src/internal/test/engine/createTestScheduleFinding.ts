import type { IAutoMovieCompilerFinding } from "@automovie/interface";

/** A missing cue carried beside a drawable edit. */
export function createTestScheduleFinding(): IAutoMovieCompilerFinding {
  return {
    domain: "compiler", kind: "edit", producer: "film.events", severity: "warning",
    segments: ["entries", 0, "requiredEvents", 0], sources: [], iterations: [],
    path: "$input.entries[0].requiredEvents[0]", value: "cue",
    expected: "One visible shot event", reason: "The cue is missing.",
    fix: "Check the trim and event id.",
  };
}
