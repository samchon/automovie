import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";

import type { ICandidateCommand } from "./ICandidateCommand";
import type { ICandidateRecord } from "./ICandidateRecord";

/**
 * Identify the exact presented bytes of a first candidate.
 *
 * A render source names its `render-report.json`. The report must describe a
 * published attempt, and the file beside it must still hash to the reported
 * SHA-256, so the record identifies the bytes the user received. Any other
 * source is hashed as found. Both paths stay inside the production.
 *
 * @param root The production directory.
 * @param output The commissioned output's name, the subject of a plain file.
 * @param source The presented render or file.
 * @returns The delivered subject, POSIX file path, digest and revision.
 * @throws {Error} When a path leaves the production, the render was not
 *   published, or the file differs from its report.
 */
export async function readCandidateFile(
  root: string,
  output: string,
  source: ICandidateCommand.Source,
): Promise<
  Pick<ICandidateRecord.ICandidate, "subject" | "file" | "sha256" | "revision">
> {
  if (source.type === "file") {
    const file: string = inside(root, source.file);
    return {
      subject: output,
      file: posix(root, file),
      sha256: digest(await readFile(file)),
      revision: null,
    };
  }
  const reportPath: string = inside(root, source.report);
  const report: IRenderReport = JSON.parse(
    await readFile(reportPath, "utf8"),
  ) as IRenderReport;
  if (report.status !== "published" || report.video === null)
    throw new Error(
      `${source.report} describes a ${report.status} render, not a presented file.`,
    );
  const file: string = path.join(path.dirname(reportPath), report.video);
  const sha256: string = digest(await readFile(file));
  if (sha256 !== report.source.sha256)
    throw new Error(
      `${posix(root, file)} differs from the SHA-256 in ${source.report}.`,
    );
  return {
    subject: report.subject,
    file: posix(root, file),
    sha256,
    revision: report.revision,
  };
}

/*
 * The render report fields that identify a published file. `source` is
 * present whenever the attempt published.
 */
interface IRenderReport {
  subject: string;
  revision: string;
  status: "published" | "blocked" | "failed";
  video: string | null;
  source: IRenderReportSource;
}

/* The published file's name and digest in a render report. */
interface IRenderReportSource {
  file: string;
  sha256: string;
}

/* Resolve a production-relative path, refusing one outside the production. */
function inside(root: string, reference: string): string {
  const file: string = path.resolve(root, reference);
  const relative: string = path.relative(root, file);
  if (relative === "" || relative.startsWith("..") || path.isAbsolute(relative))
    throw new Error(`${reference} is outside the production.`);
  return file;
}

/* The production-relative POSIX path of a resolved file. */
function posix(root: string, file: string): string {
  return path.relative(root, file).split(path.sep).join("/");
}

/* Lowercase hexadecimal SHA-256 of the bytes. */
function digest(bytes: Buffer): string {
  return createHash("sha256").update(bytes).digest("hex");
}
