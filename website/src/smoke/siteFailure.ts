import { appendFileSync } from "node:fs";

import type { preparePerson } from "../people/preparePerson";
import { MOTIONS, type MotionId } from "../showcase/catalog/MOTIONS";

type Failure =
  | { type: "person"; index: number; stage: NonNullable<ReturnType<typeof preparePerson>["failed"]>["stage"] }
  | { type: "motion"; id: MotionId }
  | { type: "smoke"; index: number; problems?: number };

/** Use only catalogue identifiers and counts. Browser input and measurements stay out of the summary. */
export function failureLine(failure: Failure): string {
  if (failure.type === "motion") {
    const motion = MOTIONS.find(({ id }) => id === failure.id);
    return `Motion export failed for ${motion?.id ?? "an unknown motion"}`;
  }
  const number = Number.isSafeInteger(failure.index) && failure.index >= 0 ? failure.index + 1 : "?";
  if (failure.type === "person") {
    const stage = ["skin", "garmentMeasurements", "scene", "appearance"].find((name) => name === failure.stage);
    return `Cast member ${number} was omitted at ${stage ?? "an unknown stage"}`;
  }
  const count = failure.problems;
  return count !== undefined && Number.isSafeInteger(count) && count > 0
    ? `Smoke case ${number} reported ${count} problem${count === 1 ? "" : "s"}`
    : `Smoke case ${number} stopped before completion`;
}

/** Record failures as they occur, even if a later case never finishes. */
export function reportSiteFailure(failure: Failure): void {
  const summary = process.env.GITHUB_STEP_SUMMARY;
  if (process.env.WEBSITE_FAILURE_DETAILS !== "1" || !summary) return;
  try {
    appendFileSync(summary, `- ${failureLine(failure)}\n`);
  } catch {
    console.error("Could not append the website failure to the job summary.");
  }
}
