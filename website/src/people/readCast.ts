import type { IAutoMovieHumanParameters } from "@automovie/interface";
import { execFileSync } from "node:child_process";
import path from "node:path";

import type { IPerson } from "./IPerson";
import { requireAdult } from "./requireAdult";

export interface IPerformer {
  readonly id: string;
  readonly name: string;
  readonly massKg: number;
  readonly parameters: IAutoMovieHumanParameters;
}

/** Only the build reads the full cast records. */
export function readCast(ids: readonly string[]): readonly IPerformer[] {
  const cast: IPerformer[] = JSON.parse(execFileSync(
    process.execPath,
    ["--disable-warning=MODULE_TYPELESS_PACKAGE_JSON", "scripts/cast.ts", ...ids],
    { cwd: path.resolve(process.cwd(), "../packages/human"), encoding: "utf8" },
  ));
  if (cast.length !== ids.length || cast.some(({ id }, i) => id !== ids[i]))
    throw new Error("The cast does not match the requested people.");
  return cast;
}

interface ICastMeasures extends Pick<IPerformer, "id" | "name" | "massKg"> {
  readonly parameters: {
    readonly body: {
      readonly ageYears?: number;
      readonly anatomy: Pick<IAutoMovieHumanParameters["body"]["anatomy"], "sex" | "stature">;
    };
  };
}

export function reachExample({ id, name, parameters }: ICastMeasures) {
  const { stature } = parameters.body.anatomy;
  if (stature === undefined) throw new Error(`${name} needs a height`);
  return { id, name, stature };
}

/** Round only for the People controls, after checking the actual age. */
export function personEntry(performer: ICastMeasures): IPerson {
  const { id, name, stature } = reachExample(performer);
  const { ageYears, anatomy: { sex } } = performer.parameters.body;
  if (ageYears === undefined || (sex !== "female" && sex !== "male"))
    throw new Error(`${name} needs an age and a sex`);
  requireAdult(ageYears, name);
  return {
    id, name, sex, age: Math.round(ageYears),
    height: Math.round(stature / 10), weight: Math.round(performer.massKg),
  };
}
