import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import type { ICandidateChange } from "./candidate/ICandidateChange";
import type { ICandidateCommand } from "./candidate/ICandidateCommand";
import type { ICandidateRecord } from "./candidate/ICandidateRecord";
import { classifyCandidateOutcome } from "./candidate/classifyCandidateOutcome";
import { rateCandidateCorrections } from "./candidate/rateCandidateCorrections";
import { readCandidateCommand } from "./candidate/readCandidateCommand";
import { readCandidateFile } from "./candidate/readCandidateFile";
import { updateCandidateRecord } from "./candidate/updateCandidateRecord";

/**
 * Record a commissioned output's first candidate, or rate a sample of records,
 * and print the result as JSON.
 */
async function main(): Promise<void> {
  const root: string = process.cwd();
  const command: ICandidateCommand = readCandidateCommand(
    process.argv.slice(2),
    new Date().toISOString(),
  );
  if (command.type === "rate") {
    const records: ICandidateRecord[] = await Promise.all(
      command.records.map(
        async (file: string): Promise<ICandidateRecord> =>
          JSON.parse(
            await readFile(path.resolve(root, file), "utf8"),
          ) as ICandidateRecord,
      ),
    );
    console.log(JSON.stringify(rateCandidateCorrections(records), null, 2));
    return;
  }
  const file: string = path.join(
    root,
    "docs",
    "acceptance",
    `${command.output}.candidate.json`,
  );
  const change: ICandidateChange =
    command.type === "change"
      ? command.change
      : {
          type: "present",
          candidate: {
            ...(await readCandidateFile(root, command.output, command.source)),
            presentedAt: command.at,
            observed: command.observed,
            decision: command.decision,
            unresolved: command.unresolved,
            cost: command.cost,
          },
        };
  const record: ICandidateRecord = updateCandidateRecord(
    command.output,
    await readRecord(file),
    change,
  );
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, `${JSON.stringify(record, null, 2)}\n`);
  console.log(
    JSON.stringify({
      record: path.relative(root, file).split(path.sep).join("/"),
      outcome: classifyCandidateOutcome(record),
    }),
  );
}

/* Read the current record, or null before intake. */
async function readRecord(file: string): Promise<ICandidateRecord | null> {
  try {
    return JSON.parse(await readFile(file, "utf8")) as ICandidateRecord;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}

void main().catch((error: unknown): void => {
  console.error(error);
  process.exitCode = 1;
});
