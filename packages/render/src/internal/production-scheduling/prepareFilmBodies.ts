import { AutoMovieFilmSound } from "@automovie/film";
import type {
  AutoMovieViseme,
  IAutoMovieFilmView,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieMark,
  IAutoMovieProductionReader,
  IAutoMovieSceneCollision,
  IAutoMovieStagedLoad,
  IAutoMovieStagedSampleBody,
} from "@automovie/interface";
import type { Object3D } from "three";

import type { IAutoMovieRenderFilmProduction } from "../../film/IAutoMovieRenderFilmProduction";
import { preparePlacedPlay } from "../draw-session/preparePlacedPlay";
import type { IStagedContact } from "../production-admission/IStagedContact";
import { STAGED_MARKS } from "../production-admission/STAGED_MARKS";
import { collectStagedAllowances } from "../production-admission/collectStagedAllowances";
import { listStagedContacts } from "../production-admission/listStagedContacts";
import { listStagedMarks } from "../production-admission/listStagedMarks";
import { projectInspectionResult } from "../production-admission/projectInspectionResult";
import type { IFilmBodies } from "./IFilmBodies";
import { listStagedPlays } from "./listStagedPlays";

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
  const staged: ReadonlySet<string> = new Set(listStagedPlays(production));
  if (!staged.size) return undefined;
  const playAt: ReturnType<typeof preparePlacedPlay> = preparePlacedPlay(
    production,
  );
  const plays: Map<string, Readonly<Record<string, IAutoMovieRenderFilmProduction.IStagedBody>>> = new Map();
  const touches: Map<string, readonly IStagedContact[]> = new Map();
  let shown: string | null = null;
  let staging: IAutoMovieFilmView.IStaged | null = null;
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
  /** What the relations bear at the shown second. Why it cannot be told goes with the picture. */
  function loadsOf(
    entryId: string,
    { second, side }: IAutoMovieFilmView.IStaged["sample"],
  ): readonly (IAutoMovieStagedLoad | null)[] {
    const read: ReturnType<IAutoMovieProductionReader["stagingLoads"]> = production.stagingLoads(entryId, second, side);
    const told: ReturnType<typeof projectInspectionResult> = projectInspectionResult(LOADS, read);
    const others = ({ check }: { readonly check: string }): boolean => check !== LOADS;
    // The marks of one second may be asked for several times.
    diagnostics = {
      findings: [...diagnostics.findings.filter(others), ...told.findings],
      coverage: [...diagnostics.coverage.filter(others), ...told.coverage],
    };
    return read.value ?? [];
  }
  function objectOf(entryId: string, body: string): Object3D | undefined {
    const models: Readonly<Record<string, IAutoMovieRenderFilmProduction.IStagedBody>> = modelsOf(entryId);
    return Object.hasOwn(models, body) ? models[body]!.object : undefined;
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
      staging = null;
      if (shown !== null && shown !== entryId)
        for (const model of Object.values(modelsOf(shown)))
          model.write({ type: "absent" }, seconds);
      shown = entryId !== null && staged.has(entryId) ? entryId : null;
      if (shown === null) return;
      const layer: ReturnType<IAutoMovieProductionReader["layer"]> = production.layer(shown, seconds);
      staging = layer.value?.view.staged ?? null;
      if (staging) write(shown, staging);
      const told: ReturnType<typeof projectInspectionResult> = projectInspectionResult(CHECK, layer);
      diagnostics = {
        findings: [...told.findings, ...diagnostics.findings],
        coverage: [...told.coverage, ...diagnostics.coverage],
      };
    },
    diagnostics: (): Pick<IAutoMovieInspectionDiagnostics, "findings" | "coverage"> => diagnostics,
    allowances: (root): readonly IAutoMovieSceneCollision.IAllowance[] => {
      if (shown === null) return [];
      const entryId: string = shown;
      return collectStagedAllowances(root, contactsOf(entryId), (
        id,
      ): Object3D | undefined => objectOf(entryId, id));
    },
    voices: (speakers): readonly (number | null)[] => {
      const held: IAutoMovieFilmView.IStaged | null = staging;
      return speakers.map(({ actor, sound = OPEN_SOUND }): number | null => {
        const at: number = held?.motion.bodies.findIndex(({ id }): boolean => id === actor) ?? -1;
        const state: IAutoMovieStagedSampleBody | undefined = held?.sample.bodies[at];
        return held && state?.type === "present"
          ? AutoMovieFilmSound.soundOpening(held.motion.bodies[at]!.rig, state.values, sound)
          : null;
      });
    },
    marks: (asks): ReturnType<IFilmBodies["marks"]> => {
      const kinds: ReadonlySet<(typeof STAGED_MARKS)[number]> = new Set(STAGED_MARKS.filter(asks));
      return (scene, camera): readonly IAutoMovieMark[] => {
        if (shown === null || !staging || !kinds.size) return [];
        const entryId: string = shown;
        const { sample }: IAutoMovieFilmView.IStaged = staging;
        return listStagedMarks({
          ...staging, kinds, scene, camera,
          loads: (): readonly (IAutoMovieStagedLoad | null)[] => loadsOf(entryId, sample),
          objectOf: (id): Object3D | undefined => objectOf(entryId, id),
        });
      };
    },
  };
}

const CHECK: string = "staged-body";
const LOADS: string = "staged-loads";

/** The sound that `IAutoMovieDialogueSpeakerBinding.sound` names when it is left out. */
const OPEN_SOUND: AutoMovieViseme = "aa";
