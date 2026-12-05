import { SCENES } from "../src/scenes/SCENES";
import { SceneStatus } from "../src/scenes/package/SceneStatus";
import { SCENES_ASSISTANCE } from "../src/scenes/data/SCENES_ASSISTANCE";
import { SCENES_HOUSEHOLD } from "../src/scenes/data/SCENES_HOUSEHOLD";
import { SCENES_VEHICLES } from "../src/scenes/data/SCENES_VEHICLES";
import { SCENES_WARDROBE } from "../src/scenes/data/SCENES_WARDROBE";
import type { IScene } from "../src/scenes/structures/IScene";
import { checkDrivingScrew } from "./checkDrivingScrew";
import { checkEverydayScenes } from "./checkEverydayScenes";
import { checkFarewellScene } from "./checkFarewellScene";
import { checkPlaygroundCues } from "./checkPlaygroundCues";
import { checkPlaygroundScheduleCuts } from "./checkPlaygroundScheduleCuts";
import type { checkSceneTakes } from "./checkSceneTakes";
import { checkTourists } from "./checkTourists";
import { checkVehicleScenes } from "./checkVehicleScenes";
import { checkVictoryLap } from "./checkVictoryLap";
import { checkWardrobeFootwear } from "./checkWardrobeFootwear";

/**
 * The named scene checks: which scenes play every take, what each check reads
 * of a played take, and the verdict on one take.
 *
 * `scenes` runs them, and the gallery bake judges with them each take it
 * already plays, so a take both play is judged once by the same code.
 */
export namespace sceneChecks {
  /**
   * The scenes whose every take must play: the families these takes added and
   * the scenes they repaired or restored.
   */
  export const PLAYED: readonly string[] = [
    ...[
      ...SCENES_ASSISTANCE,
      ...SCENES_WARDROBE,
      ...SCENES_HOUSEHOLD,
      ...SCENES_VEHICLES,
    ].map((scene: IScene): string => scene.id),
    "office",
    "fall-and-rise",
    "farewell",
    "tourists",
    "charades",
    "driving-a-screw",
    "walk-and-talk",
    "snap-and-flinch",
    "schoolyard-games",
    "toasts",
    "victory-lap",
    "victory-lap-low-five",
  ];

  /**
   * One named check that throws on failure. It reads played takes in their own
   * jobs, so a take is planned once for its track and every check that reads
   * it, and it plays the variants no take publishes in a job of its own.
   */
  export interface ICheck {
    /** What it checks, for the report. */
    name: string;

    /** The played takes it reads. */
    readers: readonly checkSceneTakes.IReader[];

    /** Plays and checks what no published take plays, if anything. */
    probe: (() => void) | null;

    /** The scene that must have its templates before its refusal probe runs. */
    probeScene?: string;
  }

  /** Each named check; all run, so one failure does not hide another. */
  export const CHECKS: readonly ICheck[] = [
    { name: "Wardrobe footwear", readers: checkWardrobeFootwear.READERS, probe: null },
    {
      name: "office and Fall and Rise",
      readers: checkEverydayScenes.READERS,
      probe: checkEverydayScenes.probe,
      probeScene: "fall-and-rise",
    },
    {
      name: "Farewell",
      readers: checkFarewellScene.READERS,
      probe: checkFarewellScene.probe,
      probeScene: "farewell",
    },
    { name: "Tourists", readers: checkTourists.READERS, probe: null },
    {
      name: "Driving a Screw",
      readers: checkDrivingScrew.READERS,
      probe: null,
    },
    {
      name: "Victory lap with a low five",
      readers: checkVictoryLap.READERS,
      probe: checkVictoryLap.probe,
      probeScene: "victory-lap-low-five",
    },
    {
      name: "vehicles",
      readers: checkVehicleScenes.READERS,
      probe: checkVehicleScenes.probe,
      probeScene: "a-bicycle-ride",
    },
    { name: "playground cue tracks", readers: [], probe: checkPlaygroundCues },
    {
      name: "playground schedule cuts",
      readers: [],
      probe: checkPlaygroundScheduleCuts,
    },
  ];

  /** Scenes awaiting a package template, with their requested IDs and causes. */
  export function dependencies(): ReadonlyMap<string, readonly string[]> {
    const byId: Map<string, readonly string[]> = new Map();
    for (const scene of SCENES) {
      const status: SceneStatus.Status = SceneStatus.of(scene);
      if (status.kind === "waits") byId.set(scene.id, status.missing);
    }
    return byId;
  }

  /**
   * Judge one played take: why it did not play, or run every check's reading
   * of it. Each reading runs even when another fails, so the verdict names
   * every check the take breaks.
   *
   * @param job The take.
   * @param result What playing it gave.
   * @returns Every failure, one per line, or null when the take played and
   *   every reading held.
   */
  export function judge(
    job: checkSceneTakes.ITakeJob,
    result: checkSceneTakes.IResult,
  ): string | null {
    if (result.success === false) return result.reason;
    const failures: string[] = [];
    for (const { name, readers } of CHECKS)
      for (const reader of readers)
        if (reader.scene === job.id && reader.takes.includes(job.index))
          try {
            reader.read(result.played);
          } catch (error: unknown) {
            failures.push(`${name}: ${reason(error)}`);
          }
    return failures.length === 0 ? null : failures.join("\n");
  }

  /**
   * A thrown value's message.
   *
   * @param error The thrown value.
   * @returns Its message, or the value as text.
   */
  export function reason(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
  }
}
