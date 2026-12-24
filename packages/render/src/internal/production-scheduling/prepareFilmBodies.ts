import type {
  IAutoMovieFilmView,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieProductionReader,
  IAutoMovieSceneCollision,
  IAutoMovieSequenceDisplay,
  IAutoMovieStagedSampleBody,
} from "@automovie/interface";
import type { Object3D } from "three";

import type { IAutoMovieRenderFilmProduction } from "../../film/IAutoMovieRenderFilmProduction";
import { preparePlacedPlay } from "../draw-session/preparePlacedPlay";
import type { IStagedContact } from "../production-admission/IStagedContact";
import { collectStagedAllowances } from "../production-admission/collectStagedAllowances";
import { listStagedContacts } from "../production-admission/listStagedContacts";
import { projectInspectionRefusal } from "../production-admission/projectInspectionRefusal";
import type { IFilmBodies } from "./IFilmBodies";

/**
 * Write the bodies of each staged play onto their drawn models at every placement.
 *
 * What has no model, and what a model does not show, is named with the picture. A
 * film without a staged play has nothing to write.
 */
export function prepareFilmBodies(
  production: IAutoMovieProductionReader,
  bodiesOf: (
    entryId: string,
  ) => Readonly<Record<string, IAutoMovieRenderFilmProduction.IStagedBody>> = (): Readonly<Record<string, never>> => ({}),
): IFilmBodies | undefined {
  const { entries, layers = [] }: IAutoMovieSequenceDisplay = production.layout;
  const staged: ReadonlySet<string> = new Set([...entries, ...layers.flatMap((
    { clips },
  ) => clips)]
    .filter(({ type, entryId }): boolean => type === "play" && production.staging(entryId).success)
    .map(({ entryId }): string => entryId));
  if (!staged.size) return undefined;
  const playAt: ReturnType<typeof preparePlacedPlay> = preparePlacedPlay(
    production,
  );
  const plays: Map<string, Readonly<Record<string, IAutoMovieRenderFilmProduction.IStagedBody>>> = new Map();
  const touches: Map<string, readonly IStagedContact[]> = new Map();
  let shown: string | null = null;
  let diagnostics: Pick<IAutoMovieInspectionDiagnostics, "findings" | "coverage"> = {
    findings: [],
    coverage: [],
  };

  function modelsOf(
    entryId: string,
  ): Readonly<Record<string, IAutoMovieRenderFilmProduction.IStagedBody>> {
    let models: Readonly<Record<string, IAutoMovieRenderFilmProduction.IStagedBody>> | undefined = plays.get(
      entryId,
    );
    if (!models) plays.set(entryId, models = bodiesOf(entryId));
    return models;
  }
  function contactsOf(entryId: string): readonly IStagedContact[] {
    let contacts: readonly IStagedContact[] | undefined = touches.get(entryId);
    if (!contacts) {
      const { value: compiled }: ReturnType<IAutoMovieProductionReader["staging"]> = production.staging(
        entryId,
      );
      touches.set(entryId, contacts = compiled ? listStagedContacts(compiled,
        (interval): IAutoMovieProductionReader.IProjection | null => production.project(entryId, interval).value) : []);
    }
    return contacts;
  }
  function write(
    entryId: string,
    { motion, sample }: IAutoMovieFilmView.IStaged,
  ): void {
    const models: Readonly<Record<string, IAutoMovieRenderFilmProduction.IStagedBody>> = modelsOf(
      entryId,
    );
    const findings: IAutoMovieInspectionDiagnostics.IFinding[] = [];
    const tell = (
      body: string,
      code: string,
      category: "error" | "warning",
      message: string,
    ): void =>
      void findings.push({
        check: CHECK, key: JSON.stringify([entryId, body, code]), code, paths: [body],
        // The picture is given with what it lacks.
        category, blocks: false, confidence: "confirmed", message, witness: {},
      });
    for (const [i, { id }] of motion.bodies.entries()) {
      const state: IAutoMovieStagedSampleBody = sample.bodies[i]!;
      const model: IAutoMovieRenderFilmProduction.IStagedBody | undefined = Object.hasOwn(
        models,
        id,
      )
        ? models[id]
        : undefined;
      model?.write(state, sample.second, sample.side);
      if (state.type !== "present") continue;
      if (!model) {
        tell(
          id,
          "body-undrawn",
          "error",
          `The body "${id}" of the staging "${motion.staging}" has no drawn model.`,
        );
        continue;
      }
      for (const [names, code, what] of [
        [model.bare, "links-undrawn", "links move and nothing of its model rides them"],
        [model.silent, "channels-undrawn", "channels change and no output of its model is known to carry them"],

      ] as const)
        if (names?.length)
          tell(id, code, "warning", `Of the body "${id}" these ${what}: ${names.join(", ")}.`);
    }
    for (const id of Object.keys(models)) if (
      !motion.bodies.some((
      body,
    ): boolean => body.id === id)
    )
      tell(id, "body-unknown", "error", `The staging "${motion.staging}" has no body "${id}" for the drawn model of that name.`);
    diagnostics = {
      findings,
      coverage: findings.map((
        { key, paths },
      ): IAutoMovieInspectionDiagnostics.ICoverage =>
        ({ check: CHECK, key, paths, required: false, success: true })),
    };
  }
  return {
    place: (seconds, placed): void => {
      const entryId: string | null = playAt(seconds, placed)?.entryId ?? null;
      diagnostics = { findings: [], coverage: [] };
      if (shown !== null && shown !== entryId)
        for (const model of Object.values(modelsOf(shown)))
          model.write({ type: "absent" }, seconds);
      shown = entryId !== null && staged.has(entryId) ? entryId : null;
      if (shown === null) return;
      const layer: ReturnType<IAutoMovieProductionReader["layer"]> = production.layer(shown, seconds);
      if (!layer.success)
        diagnostics = projectInspectionRefusal(CHECK, layer.errors);
      else if (layer.value.view.staged) write(shown, layer.value.view.staged);
    },
    diagnostics: (): Pick<IAutoMovieInspectionDiagnostics, "findings" | "coverage"> => diagnostics,
    allowances: (root): readonly IAutoMovieSceneCollision.IAllowance[] => {
      if (shown === null) return [];
      const models: Readonly<Record<string, IAutoMovieRenderFilmProduction.IStagedBody>> = modelsOf(shown);
      return collectStagedAllowances(root, contactsOf(shown), (
        id,
      ): Object3D | undefined => Object.hasOwn(models, id) ? models[id]!.object : undefined);
    },
  };
}

const CHECK: string = "staged-body";
