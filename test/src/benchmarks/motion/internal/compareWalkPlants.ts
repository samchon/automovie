import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryQuaternion as Quaternion } from "@automovie/geometry";
import type { IAutoMovieStaging } from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
import assert from "node:assert/strict";

import type { IMotionStage } from "../stages/IMotionStage.ts";
import { digest } from "./digest.ts";
import { readWalkPlants } from "./readWalkPlants.ts";
import { walkPlantCases } from "./walkPlantCases.ts";

/**
 * Yield each observation before the next compile. Compare each edit with a new
 * session, its undo with the original, and the original reader after each edit.
 * Keep unsuccessful compilations that publish a playable result.
 */
export function* compareWalkPlants(cases: readonly ILayout[] = walkPlantCases()) {
  const reference = new Map<string, Float64Array[]>();
  for (const { layout, declarations, requests } of cases) {
    const original = requests[0]!;
    assert.equal(original.name, "original");
    const live = new AutoMovieCompiler();
    try {
      assert(live.replace(declarations).success);
      const first = capture(live, original);
      for (const request of requests) {
        const { name } = request;
        const retained = request === original ? first : capture(live, request);
        const { observation } = retained;
        yield { layout, name, phase: "retained" as const, observation };
        const fresh = new AutoMovieCompiler();
        try {
          assert(fresh.replace(declarations).success);
          const frames: Float64Array[] = [];
          const cold = capture(fresh, request, frames).observation;
          const against = name === "reverse" ? "pair.original"
            : layout === "translated" ? "solo." + name : "translated." + name;
          const prior = reference.get(against);
          if (layout !== "pair" || name === "original") reference.set(layout + "." + name, frames);
          yield {
            layout, name, phase: "fresh" as const, observation: cold,
            matchesRetained: cold.hash === observation.hash,
            local: prior && frames.length && prior.length ? { against, ...compare(prior, frames) } : null,
          };
        } finally {
          fresh.close();
        }
        if (request === original) continue;
        const old = first.seek();
        const undo = capture(live, original).observation;
        yield {
          layout, name, phase: "undo" as const, observation: undo,
          matchesOriginal: undo.hash === first.observation.hash,
          oldReaderStable: old && digest(old) === digest(first.observation.playback),
        };
      }
    } finally {
      live.close();
    }
  }
}

interface ILayout {
  readonly layout: string;
  readonly declarations: IMotionStage["declarations"];
  readonly requests: readonly {
    name: string;
    staging: IAutoMovieStaging;
    goals: readonly { id: string; x: number; z: number }[];
  }[];
}

function capture(owner: AutoMovieCompiler, { staging, goals }: ILayout["requests"][number], frames?: Float64Array[]) {
  const result = owner.staging.compile({ staging });
  const compiled = result.value;
  const reader = compiled && AutoMovieKinematicsMotionPlaying.prepare({ motion: compiled.motion });
  const findings = {
    errors: result.success ? [] : result.errors, warnings: result.warnings ?? [],
    reader: reader && !reader.success ? reader.errors : [],
  };
  const seek = (out?: Float64Array[]) => compiled && reader?.success
    ? readWalkPlants(compiled.motion, (at) => reader.value.read(at), goals, (id, local) => {
      if (id === "person-1") out?.push(local);
    }) : null;
  const playback = seek(frames);
  const hash = digest([findings, compiled?.motion.digest, compiled?.report, playback]);
  return { observation: { findings, playback, hash }, seek };
}

/** Compare the subject at common sided frames without requiring bitwise equality after translation. */
function compare(before: Float64Array[], after: Float64Array[]) {
  assert.equal(before.length, after.length);
  let metres = 0;
  let degrees = 0;
  for (const [i, a] of before.entries()) {
    const b = after[i]!;
    assert.equal(a.length, b.length);
    for (let j = 0; j < a.length; j += 7) {
      const rotation = (v: Float64Array) => ({ x: v[j + 3]!, y: v[j + 4]!, z: v[j + 5]!, w: v[j + 6]! });
      metres = Math.max(metres, Math.hypot(a[j]! - b[j]!, a[j + 1]! - b[j + 1]!, a[j + 2]! - b[j + 2]!));
      degrees = Math.max(degrees, Quaternion.angle(rotation(a), rotation(b)) * 180 / Math.PI);
    }
  }
  return { metres, degrees };
}
