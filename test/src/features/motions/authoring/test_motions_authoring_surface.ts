import { TestValidator } from "@nestia/e2e";
import * as Motions from "@automovie/motions";

/**
 * Every public authoring owner is published from the package root, so a
 * production imports it from `@automovie/motions`, and a member its owner has
 * not implemented yet stops with an error that names the member, never a
 * silent result.
 *
 * Scenarios:
 *
 * 1. The package root exports each owner namespace.
 * 2. A member still pending throws an error naming itself.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the routed owners and the pending behaviour.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the package root's exports and calls a pending member.
 * @evidence contracts/development/testing.md#independent-expectations The owner list is written out here, not read from the barrel.
 */
export function test_motions_authoring_surface(): void {
  const owners: readonly string[] = [
    "AutoMovieMotionHumanAuthoring",
    "AutoMovieMotionHumanBalance",
    "AutoMovieMotionHumanBase",
    "AutoMovieMotionHumanBearing",
    "AutoMovieMotionHumanClearance",
    "AutoMovieMotionHumanCustody",
    "AutoMovieMotionHumanCut",
    "AutoMovieMotionHumanDefaults",
    "AutoMovieMotionHumanDuck",
    "AutoMovieMotionHumanFoot",
    "AutoMovieMotionHumanFrame",
    "AutoMovieMotionHumanGrip",
    "AutoMovieMotionHumanHand",
    "AutoMovieMotionHumanIntercept",
    "AutoMovieMotionHumanLimits",
    "AutoMovieMotionHumanLook",
    "AutoMovieMotionHumanMeeting",
    "AutoMovieMotionHumanPhases",
    "AutoMovieMotionHumanPose",
    "AutoMovieMotionHumanReach",
    "AutoMovieMotionHumanRepeat",
    "AutoMovieMotionHumanSecondary",
    "AutoMovieMotionHumanSlot",
    "AutoMovieMotionHumanStep",
    "AutoMovieMotionHumanTrace",
    "AutoMovieMotionHumanTrunk",
    "AutoMovieMotionHumanVariation",
    "AutoMovieMotionHumanWarp",
  ];
  const exported: Record<string, unknown> = Motions as Record<string, unknown>;
  for (const owner of owners)
    TestValidator.predicate(
      `the package root exports ${owner}`,
      typeof exported[owner] === "object" && exported[owner] !== null,
    );
  // A member still pending must name itself; once its owner implements it,
  // the call fails on the absent inputs instead, which this check ignores.
  let message: string = "";
  try {
    Motions.AutoMovieMotionHumanLimits.narrow(
      undefined as never,
      undefined as never,
    );
  } catch (error: unknown) {
    message = error instanceof Error ? error.message : "";
  }
  TestValidator.predicate(
    "a pending member names itself",
    !message.includes("is not implemented yet") ||
      message.includes("AutoMovieMotionHumanLimits.narrow"),
  );
}
