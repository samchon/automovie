import { MOTION_SOLO_TRIALS } from "../motions/MOTION_SOLO_TRIALS";
import { MotionUsage } from "../motions/MotionUsage";
import { MotionReference } from "../motions/package/MotionReference";
import type { IMotionReference } from "../motions/structures/IMotionReference";
import { SCENES, SceneTake, type IScene } from "@automovie/gallery";
import { SceneStatus } from "@automovie/gallery/compute";
import type { IBakeJob } from "./IBakeJob";

/**
 * What the build computes ahead of the visitor: the first take of every
 * listed scene that plays, and every motion that can be tried alone. A
 * motion tried only inside a scene borrows that scene's take, so it is not a
 * job of its own.
 */
export namespace BakeJobs {
  /**
   * First published takes of the visible scenes that play.
   *
   * @param catalog Scenes in page order.
   * @returns The scene jobs in the same order.
   */
  export function scenes(catalog: readonly IScene[]): IBakeJob[] {
    return catalog.filter(
      (scene: IScene): boolean =>
        scene.hidden !== true && SceneStatus.of(scene).kind === "plays",
    ).map((scene: IScene): IBakeJob => {
      const take: IScene.ITake | undefined = scene.takes[0];
      if (take === undefined) throw new Error(`${scene.id} has no published take to bake`);
      return {
        kind: "scene",
        id: scene.id,
        composition: SceneTake.apply(scene.composition!, take),
        view: scene.camera.view,
        from: 0,
      };
    });
  }

  /**
   * One job for every motion tried alone. A motion tried in a scene shares that
   * scene's take, and one without a trial has nothing to bake.
   *
   * @param names The motions, in the order the pages list them.
   * @param trial What a motion's "Try it" link opens.
   * @returns The motion jobs, one per name.
   */
  export function motions(
    names: Iterable<string>,
    trial: (name: string) => MotionUsage.ITrial | null,
  ): IBakeJob[] {
    return [...new Set(names)].flatMap((name: string): IBakeJob[] => {
      const tried: MotionUsage.ITrial | null = trial(name);
      if (tried === null || !tried.alone) return [];
      return [{
        kind: "motion",
        id: name,
        composition: tried.composition,
        view: "three-quarter",
        from:
          tried.composition.performers[0]?.actions[0]?.name === "stand"
            ? MotionUsage.OPENING
            : 0,
      }];
    });
  }

  /**
   * Every job, scenes first, in the order the pages list them.
   *
   * @returns The jobs.
   */
  export function list(): IBakeJob[] {
    const reference: IMotionReference = MotionReference.read();
    const rows: IMotionReference.IRow[] = reference.families.flatMap(
      (family: IMotionReference.IFamily): IMotionReference.IRow[] => family.rows,
    );
    return [
      ...scenes(SCENES),
      ...motions(
        [...reference.actions, ...rows].map(({ name }): string => name),
        MotionUsage.trial,
      ),
    ];
  }

  /**
   * Whether a job's refusal leaves its page to play the act's first scene.
   *
   * A trial copied from a scene opens standing, so an act that declares another
   * entry base refuses it on `base`. An authored trial sets its own entry, and
   * its refusal stays a refusal.
   *
   * @param job The refused job.
   * @param kind The refusal's kind.
   * @returns Whether the refusal is the act's entry requirement.
   */
  export function needsScene(job: IBakeJob, kind: string): boolean {
    return (
      job.kind === "motion" &&
      kind === "base" &&
      !MOTION_SOLO_TRIALS.has(job.id)
    );
  }
}
