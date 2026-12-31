// Build the people of the People page and write each as one file that a browser
// draws into `public/baked/people/`, which git ignores, with an index of those
// that are whole.
//
//   pnpm run people [<id>...]
//
// A skin and the fit of its underwear take minutes, too long for a visitor.
// `next build` reads the index and copies `public/`. A person whose skin or
// underwear fails is left out. Without a name everybody is built in order.
// Name people to build only those.
import type { IAutoMovieModel } from "@automovie/interface";
import fs from "node:fs";
import path from "node:path";

import type { IPerson } from "../src/people/IPerson";
import { preparePerson } from "../src/people/preparePerson";
import { type IPerformer, personEntry, readCast } from "../src/people/readCast";
import { reportSiteFailure } from "../src/smoke/siteFailure";
import { bake } from "./bake";

/** Whom the page offers, in its order, from the example cast of the Human package. */
const OFFERED: readonly string[] = ["hana", "caio", "imani", "jun", "olivia", "kojo"];

const FOLDER: string = path.join(process.cwd(), "public/baked/people");

async function main(): Promise<void> {
  const only: readonly string[] = process.argv.slice(2);
  fs.rmSync(path.join(FOLDER, "index.json"), { force: true });
  for (const performer of readCast(only.length ? only : OFFERED)) await build(performer);
  const whole: IPerson[] = OFFERED.filter((id) => fs.existsSync(entryOf(id)))
    .map((id) => JSON.parse(fs.readFileSync(entryOf(id), "utf8")));
  if (whole.length === 0) throw new Error("Nobody is whole");
  fs.writeFileSync(path.join(FOLDER, "index.json"), JSON.stringify(whole));
}

/** What the page says about a finished person. Its file stands beside theirs. */
function entryOf(id: string): string {
  return path.join(FOLDER, `${id}.json`);
}

async function build(performer: IPerformer): Promise<void> {
  const started: number = Date.now();
  const { id, massKg, parameters } = performer;
  fs.rmSync(entryOf(id), { force: true });
  fs.rmSync(path.join(FOLDER, `${id}.bin`), { force: true });
  const person = personEntry(performer);
  const { value, errors, failed } = preparePerson({ id, massKg, sex: person.sex, parameters });
  for (const { path: at, reason } of errors) console.error(`  ${id}: ${at}: ${reason}`);
  const elapsed = (): string => `${((Date.now() - started) / 1000).toFixed(1)} s`;
  if (value === null) {
    reportSiteFailure({ type: "person", index: OFFERED.indexOf(id), stage: failed.stage, findings: errors });
    console.error(`${id} failed at ${failed.stage}`, JSON.stringify(failed.measurement ?? null));
    console.log(`${id}: left out after ${elapsed()}`);
    return;
  }
  const size: number = await bake<IAutoMovieModel>("people", id, value);
  fs.writeFileSync(entryOf(id), JSON.stringify(person));
  console.log(`${id}: ${size} KiB, built in ${elapsed()}`);
}

main().catch((error: unknown): void => {
  console.error(error);
  process.exitCode = 1;
});
