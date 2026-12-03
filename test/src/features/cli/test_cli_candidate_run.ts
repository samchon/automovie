import { TestValidator } from "@nestia/e2e";
import {
  AutoMovieCliCandidate,
  type IAutoMovieCliCandidateRecord,
} from "automovie";
import assert from "node:assert/strict";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";

/**
 * The packaged candidate host binds a report's published bytes to a record.
 *
 * Scenarios:
 *
 * 1. Intake writes the production-owned record under its original relative path.
 * 2. A report naming a video through another directory or carrying a stale hash
 *    refuses before presentation, leaving the open record intact.
 * 3. Correct publication binds the exact bytes, reported subject and revision.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Identifies the persisted record path, the two publication refusals and the provenance fields required for a recorded presentation.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public package operation on one temporary production, one three-byte video and one report, observing its JSON response and persisted first-candidate record.
 * @evidence contracts/development/testing.md#independent-expectations The fixed SHA-256 of the UTF-8 bytes abc and literal dates, names and paths distinguish an admitted publication from either invalid receipt.
 */
export async function test_cli_candidate_run(): Promise<void> {
  const root: string = await fs.mkdtemp(
    path.join(os.tmpdir(), "automovie-candidate-"),
  );
  const record: string = "docs/acceptance/first.candidate.json";
  const sha256: string =
    "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad";
  const present: readonly string[] = [
    "present",
    "--output",
    "first",
    "--report",
    "render-report.json",
    "--mode",
    "playback",
    "--scope",
    "whole",
    "--decision",
    "presented",
  ];
  const receipt = async (video: string, digest: string): Promise<void> =>
    fs.writeFile(
      path.join(root, "render-report.json"),
      JSON.stringify({
        subject: "subject-from-report",
        revision: "recorded-revision",
        status: "published",
        video,
        source: { file: "film.mp4", sha256: digest },
      }),
    );
  try {
    TestValidator.equals(
      "intake",
      JSON.parse(
        await AutoMovieCliCandidate.run({
          root,
          args: [
            "open",
            "--output",
            "first",
            "--commission",
            "direct-film",
            "--production",
            "independent",
          ],
          now: "2026-03-01T09:00:00Z",
        }),
      ),
      { record, outcome: "no-candidate" },
    );
    const file: string = path.join(root, record);
    const opened: string = await fs.readFile(file, "utf8");
    await fs.writeFile(path.join(root, "film.mp4"), "abc");
    await fs.mkdir(path.join(root, "media"));
    await fs.writeFile(path.join(root, "media", "film.mp4"), "abc");
    const run = (): Promise<string> =>
      AutoMovieCliCandidate.run({
        root,
        args: present,
        now: "2026-03-01T10:00:00Z",
      });
    await receipt("media/film.mp4", sha256);
    await assert.rejects(run, /must name a video beside the report/u);
    await receipt("film.mp4", "0".repeat(64));
    await assert.rejects(run, /differs from the SHA-256/u);
    TestValidator.equals(
      "refusals retain intake",
      await fs.readFile(file, "utf8"),
      opened,
    );

    await receipt("film.mp4", sha256);
    TestValidator.equals("presentation", JSON.parse(await run()), {
      record,
      outcome: "pending",
    });
    const stored: IAutoMovieCliCandidateRecord = JSON.parse(
      await fs.readFile(file, "utf8"),
    ) as IAutoMovieCliCandidateRecord;
    TestValidator.equals("presented candidate", stored.candidate, {
      subject: "subject-from-report",
      file: "film.mp4",
      sha256,
      revision: "recorded-revision",
      presentedAt: "2026-03-01T10:00:00Z",
      observed: { mode: "playback", scope: "whole" },
      decision: "presented",
      unresolved: [],
      cost: null,
    });
  } finally {
    await fs.rm(root, { recursive: true });
  }
}
