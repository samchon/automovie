import { AutoMovieFilmSound } from "@automovie/film";
import type {
  AutoMovieViseme,
  IAutoMovieFilmView,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieMark,
  IAutoMovieProductionReader,
  IAutoMovieSceneCollision,
  IAutoMovieStagedMotion,
  IAutoMovieStagedSampleBody,
} from "@automovie/interface";
import type { Object3D } from "three";

import type { IAutoMovieRenderFilmProduction } from "../../film/IAutoMovieRenderFilmProduction";
import { preparePlacedPlay } from "../draw-session/preparePlacedPlay";
import { STAGED_MARKS } from "../production-admission/STAGED_MARKS";
import { collectStagedAllowances } from "../production-admission/collectStagedAllowances";
import { listStagedContacts } from "../production-admission/listStagedContacts";
import { listStagedMarks } from "../production-admission/listStagedMarks";
import { prepareStagedContactWindows } from "../production-admission/prepareStagedContactWindows";
import { projectInspectionResult } from "../production-admission/projectInspectionResult";
import type { IFilmBodies } from "./IFilmBodies";
import { findDrawnBody } from "./findDrawnBody";
import { findSharedPlay } from "./findSharedPlay";
import { isHeldAtOrigin } from "./isHeldAtOrigin";
import { listStagedPlays } from "./listStagedPlays";
import { prepareStagedStraying } from "./prepareStagedStraying";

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
  layout: IAutoMovieProductionReader["layout"] = production.layout,
  prepared?: ReturnType<typeof preparePlacedPlay>,
  staged: ReturnType<typeof listStagedPlays> = listStagedPlays(production, layout),
): IFilmBodies | undefined {
  if (!staged.size) return undefined;
  const playAt: ReturnType<typeof preparePlacedPlay> = prepared ?? preparePlacedPlay(
    production, layout,
  );
  const indices: Map<string, Map<string, number>> = new Map();
  const plays: Map<string, Readonly<Record<string, IAutoMovieRenderFilmProduction.IStagedBody>>> = new Map();
  const touches: Map<string, ReturnType<typeof prepareStagedContactWindows>> = new Map();
  const listDiagnostics: Map<
    string,
    Map<string, Map<string, ICachedListDiagnostic>>
  > = new Map();
  const staticDiagnostics: Map<
    string,
    Map<string, Map<string, ICachedStaticDiagnostic>>
  > = new Map();
  /** The motion that each play was last drawn from. */
  const motions: Map<string, IAutoMovieStagedMotion> = new Map();
  const strayings: Map<IAutoMovieStagedMotion, ReturnType<typeof prepareStagedStraying>> = new Map();
  let shown: string | null = null;
  let staging: IAutoMovieFilmView.IStaged | null = null;
  let loads: ReturnType<IAutoMovieProductionReader["stagingLoads"]> | undefined;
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
  function contactsOf(entryId: string): ReturnType<typeof prepareStagedContactWindows> {
    let contacts = touches.get(entryId);
    if (!contacts) {
      const compiled = staged.get(entryId)?.value;
      contacts = prepareStagedContactWindows(compiled ? listStagedContacts(compiled,
        (interval): IAutoMovieProductionReader.IProjection | null => production.project(entryId, interval).value) : []);
      touches.set(entryId, contacts);
    }
    return contacts;
  }
  function objectOf(entryId: string, body: string): Object3D | undefined {
    const models: Readonly<Record<string, IAutoMovieRenderFilmProduction.IStagedBody>> = modelsOf(
      entryId,
    );
    return Object.hasOwn(models, body) ? models[body]!.object : undefined;
  }
  function reuseStatic(
    entryId: string,
    body: string,
    code: string,
    stagingId: string,
    category: "error" | "warning",
    buildMessage: () => string,
  ): ICachedDiagnosticPair {
    let byBody = staticDiagnostics.get(entryId);
    if (byBody === undefined) {
      byBody = new Map();
      staticDiagnostics.set(entryId, byBody);
    }
    let byCode = byBody.get(body);
    if (byCode === undefined) {
      byCode = new Map();
      byBody.set(body, byCode);
    }
    const cached: ICachedStaticDiagnostic | undefined = byCode.get(code);
    if (cached !== undefined && cached.staging === stagingId) return cached;
    const key: string = JSON.stringify([entryId, body, code]);
    const paths: readonly string[] = [body];
    const finding: IAutoMovieInspectionDiagnostics.IFinding = {
      check: CHECK,
      key,
      code,
      paths,
      // The picture is given with what it lacks.
      category,
      blocks: false,
      confidence: "confirmed",
      message: buildMessage(),
      witness: {},
    };
    const coverage: IAutoMovieInspectionDiagnostics.ICoverage = {
      check: CHECK,
      key,
      paths,
      required: false,
      success: true,
    };
    const next: ICachedStaticDiagnostic = {
      staging: stagingId,
      finding,
      coverage,
    };
    byCode.set(code, next);
    return next;
  }
  function reuseList(
    entryId: string,
    body: string,
    code: string,
    names: readonly string[],
    what: string,
  ): ICachedDiagnosticPair {
    let byBody = listDiagnostics.get(entryId);
    if (byBody === undefined) {
      byBody = new Map();
      listDiagnostics.set(entryId, byBody);
    }
    let byCode = byBody.get(body);
    if (byCode === undefined) {
      byCode = new Map();
      byBody.set(body, byCode);
    }
    const cached: ICachedListDiagnostic | undefined = byCode.get(code);
    if (cached !== undefined && sameNames(cached.names, names)) return cached;
    const key: string = JSON.stringify([entryId, body, code]);
    const paths: readonly string[] = [body];
    const finding: IAutoMovieInspectionDiagnostics.IFinding = {
      check: CHECK,
      key,
      code,
      paths,
      category: "warning",
      blocks: false,
      confidence: "confirmed",
      message: `Of the body "${body}" these ${what}: ${names.join(", ")}.`,
      witness: {},
    };
    const coverage: IAutoMovieInspectionDiagnostics.ICoverage = {
      check: CHECK,
      key,
      paths,
      required: false,
      success: true,
    };
    const next: ICachedListDiagnostic = {
      names: names.slice(),
      finding,
      coverage,
    };
    byCode.set(code, next);
    return next;
  }
  function write(
    entryId: string,
    { motion, sample }: IAutoMovieFilmView.IStaged,
  ): void {
    const models: Readonly<Record<string, IAutoMovieRenderFilmProduction.IStagedBody>> = modelsOf(
      entryId,
    );
    const findings: IAutoMovieInspectionDiagnostics.IFinding[] = [];
    const coverage: IAutoMovieInspectionDiagnostics.ICoverage[] = [];
    let numbers: Map<string, number> | undefined = indices.get(entryId);
    if (!numbers) {
      numbers = new Map();
      for (const [i, { id }] of motion.bodies.entries())
        if (!numbers.has(id)) numbers.set(id, i);
      indices.set(entryId, numbers);
    }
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
        const pair: ICachedDiagnosticPair = reuseStatic(
          entryId,
          id,
          "body-undrawn",
          motion.staging,
          "error",
          (): string =>
            `The body "${id}" of the staging "${motion.staging}" has no drawn model.`,
        );
        findings.push(pair.finding);
        coverage.push(pair.coverage);
        continue;
      }
      if (model.bare?.length) {
        const pair: ICachedDiagnosticPair = reuseList(
          entryId,
          id,
          "links-undrawn",
          model.bare,
          "links move and nothing of its model rides them",
        );
        findings.push(pair.finding);
        coverage.push(pair.coverage);
      }
      if (model.silent?.length) {
        const pair: ICachedDiagnosticPair = reuseList(
          entryId,
          id,
          "channels-undrawn",
          model.silent,
          "channels change and no output of its model is known to carry them",
        );
        findings.push(pair.finding);
        coverage.push(pair.coverage);
      }
    }
    for (const id of Object.keys(models))
      if (!numbers.has(id)) {
        const pair: ICachedDiagnosticPair = reuseStatic(
          entryId,
          id,
          "body-unknown",
          motion.staging,
          "error",
          (): string =>
            `The staging "${motion.staging}" has no body "${id}" for the drawn model of that name.`,
        );
        findings.push(pair.finding);
        coverage.push(pair.coverage);
      }
    diagnostics = { findings, coverage };
  }
  return {
    place: (seconds, placed): void => {
      const entryId: string | null = playAt(seconds, placed)?.entryId ?? null;
      diagnostics = { findings: [], coverage: [] };
      staging = null;
      loads = undefined;
      if (shown !== null && shown !== entryId)
        for (const model of Object.values(modelsOf(shown)))
          model.write({ type: "absent" }, seconds);
      shown = entryId !== null && staged.has(entryId) ? entryId : null;
      if (shown === null) return;
      const read: ReturnType<IAutoMovieProductionReader["layerStaged"]> = production.layerStaged(shown, seconds);
      staging = read.value;
      if (staging) motions.set(shown, staging.motion);
      if (staging) write(shown, staging);
      else
        for (const model of Object.values(modelsOf(shown)))
          model.write({ type: "absent" }, seconds);
      const told: ReturnType<typeof projectInspectionResult> = projectInspectionResult(CHECK, read);
      diagnostics = {
        findings: [...told.findings, ...diagnostics.findings],
        coverage: [...told.coverage, ...diagnostics.coverage],
      };
    },
    diagnostics: (): Pick<IAutoMovieInspectionDiagnostics, "findings" | "coverage"> => diagnostics,
    allowances: (root, localSeconds, offset, sweeps, through, stagedOnly): readonly IAutoMovieSceneCollision.IAllowance[] => {
      if (shown === null) return [];
      const entryId: string = shown;
      const contacts = contactsOf(entryId)(localSeconds, offset, sweeps, through, stagedOnly);
      return collectStagedAllowances(root, contacts, (
        id,
      ): Object3D | undefined => objectOf(entryId, id));
    },
    straying: ({ object, bounds, world, from, to }): number => {
      const entryId: string | null = findSharedPlay(playAt, from, to);
      const motion: IAutoMovieStagedMotion | undefined =
        entryId === null ? undefined : motions.get(entryId);
      if (entryId === null || motion === undefined) return Infinity;
      const found: ReturnType<typeof findDrawnBody> = findDrawnBody(modelsOf(entryId), object);
      const link: string | null = found?.model.carrier?.(object) ?? null;
      if (found === null || link === null || !isHeldAtOrigin(found.model.object!)) return Infinity;
      const start: number | undefined = production.layerClock(entryId, from).value?.filmSecond;
      const end: number | undefined = production.layerClock(entryId, to).value?.filmSecond;
      if (start === undefined || end === undefined) return Infinity;
      let measure: ReturnType<typeof prepareStagedStraying> | undefined = strayings.get(motion);
      if (measure === undefined)
        strayings.set(motion, (measure = prepareStagedStraying(motion)));
      return measure({ body: found.id, link, bounds, world, start, end });
    },
    voices: (speakers): readonly (number | null)[] => {
      const held: IAutoMovieFilmView.IStaged | null = staging;
      const numbers = shown === null ? undefined : indices.get(shown);
      return speakers.map(({ actor, sound = OPEN_SOUND }): number | null => {
        const at: number = numbers?.get(actor) ?? -1;
        const state: IAutoMovieStagedSampleBody | undefined = held?.sample.bodies[at];
        return held && state?.type === "present"
          ? AutoMovieFilmSound.soundOpening(held.motion.bodies[at]!.rig, state.values, sound)
          : null;
      });
    },
    marks: (asks, report): ReturnType<IFilmBodies["marks"]> => {
      const kinds: ReadonlySet<(typeof STAGED_MARKS)[number]> = new Set(STAGED_MARKS.filter(asks));
      return (scene, camera): readonly IAutoMovieMark[] => {
        if (shown === null || !staging || !kinds.size) return [];
        const entryId: string = shown;
        const { sample }: IAutoMovieFilmView.IStaged = staging;
        return listStagedMarks({
          ...staging, kinds, scene, camera,
          loads: () => {
            // One load solve serves every force pass of this placement. Its
            // findings belong only to the passes that ask for those forces.
            loads ??= production.stagingLoads(entryId, sample.second, sample.side);
            if (!loads.success || loads.warnings?.length)
              report?.([], projectInspectionResult(LOADS, loads));
            return loads.value ?? undefined;
          },
          report: (error): void => {
            // The reader has already explained a missing array.
            if (loads?.value !== null) report?.([error]);
          },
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

interface ICachedDiagnosticPair {
  readonly finding: IAutoMovieInspectionDiagnostics.IFinding;
  readonly coverage: IAutoMovieInspectionDiagnostics.ICoverage;
}

interface ICachedListDiagnostic extends ICachedDiagnosticPair {
  readonly names: readonly string[];
}

interface ICachedStaticDiagnostic extends ICachedDiagnosticPair {
  readonly staging: string;
}

function sameNames(
  cached: readonly string[],
  current: readonly string[],
): boolean {
  if (cached.length !== current.length) return false;
  for (let i: number = 0; i < cached.length; ++i)
    if (cached[i] !== current[i]) return false;
  return true;
}
