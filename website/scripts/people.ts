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
import type { IAutoMovieHumanParameters, IAutoMovieModel } from "@automovie/interface";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

import type { IPerson } from "../src/people/IPerson";
import { preparePerson } from "../src/people/preparePerson";
import { requireAdult } from "../src/people/requireAdult";
import { bake } from "./bake";

/** Whom the page offers, in its order, from the example cast of the Human package. */
const OFFERED: readonly string[] = ["hana", "caio", "imani", "jun", "olivia", "kojo"];

const FOLDER: string = path.join(process.cwd(), "public/baked/people");

interface IPerformer {
  readonly id: string;
  readonly name: string;
  readonly massKg: number;
  readonly parameters: IAutoMovieHumanParameters;
}

async function main(): Promise<void> {
  const only: readonly string[] = process.argv.slice(2);
  fs.rmSync(path.join(FOLDER, "index.json"), { force: true });
  for (const performer of readCast(only.length ? only : OFFERED)) await build(performer);
  const whole: IPerson[] = OFFERED.filter((id) => fs.existsSync(entryOf(id)))
    .map((id) => JSON.parse(fs.readFileSync(entryOf(id), "utf8")));
  if (whole.length === 0) throw new Error("Nobody is whole");
  fs.writeFileSync(path.join(FOLDER, "index.json"), JSON.stringify(whole));
}

function readCast(ids: readonly string[]): readonly IPerformer[] {
  return JSON.parse(execFileSync(
    process.execPath,
    ["--disable-warning=MODULE_TYPELESS_PACKAGE_JSON", "scripts/cast.ts", ...ids],
    { cwd: path.resolve(process.cwd(), "../packages/human"), encoding: "utf8" },
  ));
}

/** What the page says about a finished person. Its file stands beside theirs. */
function entryOf(id: string): string {
  return path.join(FOLDER, `${id}.json`);
}

async function build({ id, name, massKg, parameters }: IPerformer): Promise<void> {
  const started: number = Date.now();
  const { ageYears, anatomy: { sex, stature } } = parameters.body;
  if (ageYears === undefined || stature === undefined || (sex !== "female" && sex !== "male"))
    throw new Error(`${name} needs an age, a sex and a height`);
  fs.rmSync(entryOf(id), { force: true });
  fs.rmSync(path.join(FOLDER, `${id}.bin`), { force: true });
  requireAdult(ageYears, name);
  const { value, errors, failed } = preparePerson({ id, massKg, sex, parameters });
  for (const { path: at, reason } of errors) console.error(`  ${id}: ${at}: ${reason}`);
  const took: string = `${((Date.now() - started) / 1000).toFixed(1)} s`;
  if (value === null) {
    console.error(`${id} failed at ${failed.stage}`, JSON.stringify(failed.measurement ?? null));
    console.log(`${id}: left out after ${took}`);
    return;
  }
  const size: number = await bake<IAutoMovieModel>("people", id, value);
  const person: IPerson = {
    id, name, sex, age: Math.round(ageYears), height: Math.round(stature / 10), weight: Math.round(massKg),
  };
  fs.writeFileSync(entryOf(id), JSON.stringify(person));
  console.log(`${id}: ${size} KiB, built in ${took}`);
}

main().catch((error: unknown): void => {
  console.error(error);
  process.exitCode = 1;
});
