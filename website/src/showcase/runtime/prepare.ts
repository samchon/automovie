import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieErrorBase } from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
import type { IAutoMovieRenderDrawScene } from "@automovie/render";

import type { ISceneRecipe } from "../catalog/stage";
import { collect } from "./collect";
import { declare } from "./declare";
import type { Drawing, ILoads, IPerformance } from "./types";

export interface IPreparedScene {
  readonly data: IPerformance;
  readLoads(second: number): ILoads;
  close(): void;
}

/** Only plain snapshots cross into the drawing host. The session retains the load reader. */
export function prepare(
  id: string,
  recipe: ISceneRecipe,
  progress?: (message: string) => void,
): IPreparedScene {
  const compiler = new AutoMovieCompiler();
  try {
    const { declarations, staging } = declare(id, recipe);
    const findings: IAutoMovieErrorBase[] = [];
    const notes: string[] = [];
    const drawings = new Map<string, Drawing>();
    collect(findings, compiler.replace(declarations));
    progress?.("Compiling the motion and checking contacts…");
    const result = compiler.staging.compile({ staging });
    const compiled = collect(findings, result);
    const motion = compiled === null ? null : AutoMovieKinematicsMotionPlaying.whole(compiled);
    const events: IAutoMovieRenderDrawScene.IEvent[] = [];
    if (motion !== null) {
      progress?.("Preparing the cast and props…");
      const wanted = new Map(recipe.events.map(({ id, label }) => [id, label]));
      const reached = new Set<string>();
      for (const { statement: { path, passes }, second } of motion.instants) {
        const key = path.join("/");
        const label = wanted.get(key);
        if (label === undefined || second === null) continue;
        const suffix = passes.length ? "#" + passes.join(".") : "";
        events.push({ id: key + suffix, label, seconds: second });
        reached.add(key);
      }
      for (const key of wanted.keys())
        if (!reached.has(key)) notes.push("No time was resolved for " + key + ".");
      events.sort((a, b) => a.seconds - b.seconds);
      for (const actor of recipe.actors) {
        const bones = collect(findings, compiler.model.product(
          { target: "human", id: actor.id }, { type: "polygonBind" },
        ));
        const humanoid = collect(findings, compiler.model.product(
          { target: "human", id: actor.id }, { type: "humanoid" },
        ));
        if (bones !== null && humanoid !== null)
          drawings.set(actor.id, { type: "polygon", bones, humanoid });
      }
      for (const { model } of recipe.props ?? []) {
        const visual = collect(findings, compiler.model.product(model.id, { type: "scene" }));
        const joints = collect(findings, compiler.model.product(model.id, { type: "joints" }));
        if (visual !== null && joints !== null)
          drawings.set(model.id, { type: "model", model: visual, joints });
      }
    }
    const loadFindings: IAutoMovieErrorBase[] = [];
    let reader: ReturnType<typeof compiler.staging.prepareLoads>["value"] | undefined;
    return {
      data: {
        roles: recipe.actors.map(({ id }) => id),
        props: (recipe.props ?? []).map(({ model }) => model.id),
        motion, drawings, findings, events, notes,
        checks: recipe.checks, camera: recipe.camera, audit: AutoMovieCompiler.audit([result]),
      },
      readLoads(second: number): ILoads {
        if (reader === undefined)
          reader = collect(loadFindings, compiler.staging.prepareLoads({ staging }));
        const side = second === motion?.interval.end ? "left" : "right";
        return { second, loads: reader?.read({ second, side }) ?? null, findings: loadFindings };
      },
      close: () => compiler.close(),
    };
  } catch (error) {
    compiler.close();
    throw error;
  }
}
