import { HUMAN_DRILL_CADENCES as HUMAN_DRILL_CADENCESSource } from "../lexicon/internal/HUMAN_DRILL_CADENCES";
import { HUMAN_MILITARY_DRILL_AIM } from "../lexicon/presets/HUMAN_MILITARY_DRILL_AIM";
import { HUMAN_MILITARY_DRILL_BITE_CARTRIDGE } from "../lexicon/presets/HUMAN_MILITARY_DRILL_BITE_CARTRIDGE";
import { HUMAN_MILITARY_DRILL_COVER_VENT } from "../lexicon/presets/HUMAN_MILITARY_DRILL_COVER_VENT";
import { HUMAN_MILITARY_DRILL_FRONT_KICK } from "../lexicon/presets/HUMAN_MILITARY_DRILL_FRONT_KICK";
import { HUMAN_MILITARY_DRILL_HOOK } from "../lexicon/presets/HUMAN_MILITARY_DRILL_HOOK";
import { HUMAN_MILITARY_DRILL_SEIZE } from "../lexicon/presets/HUMAN_MILITARY_DRILL_SEIZE";
import { HUMAN_MILITARY_DRILL_SHOULDER_ARMS } from "../lexicon/presets/HUMAN_MILITARY_DRILL_SHOULDER_ARMS";
import { HUMAN_MILITARY_DRILL_TAKE_FIRELOCK } from "../lexicon/presets/HUMAN_MILITARY_DRILL_TAKE_FIRELOCK";
import { HUMAN_MILITARY_DRILL_UPPERCUT } from "../lexicon/presets/HUMAN_MILITARY_DRILL_UPPERCUT";
import type {
  IAutoMovieMotionHumanDrillRegulation,
  IAutoMovieMotionHumanMilitaryDrill,
} from "@automovie/interface";

/**
 * Military drill: the Gait family's `march` and `doubleTime` at the
 * regulation's cadence and step (`HUMAN_DRILL_CADENCES`; US Army TC 3-21.5:
 * quick time 120 steps a minute and double time 180, on a 0.762 m step), with
 * the drill, gun drill, musket drill and gun crew rows on
 * `AutoMovieMotionHumanMilitaryDrill` (`HumanDrill`, `HumanGunDrill`,
 * `HumanMusketDrill`, `HumanGunCrew`). The drill adds no method of its own.
 *
 * The presets are the constants of `AutoMovieMotionHumanMilitaryDrill` that the
 * rows of `HumanDrill`, `HumanGunDrill` and `HumanMusketDrill` read; each names
 * the members of its law that the row fixes, and `HUMAN_DRILL_CADENCES` stays
 * the one home of the cadences.
 *
 * Presets, named parameter values spread into a law's parameters beside the
 * hold; a preset adds no method:
 *
 * - `HOOK`: The hook preset: a hook thrown by the lead hand.
 * - `UPPERCUT`: The uppercut preset: an uppercut thrown by the rear hand.
 * - `FRONT_KICK`: The front kick preset: a push kick of the lead leg.
 * - `AIM`: The aim preset: a point held for 1.5 s.
 * - `TAKE_FIRELOCK`: The take firelock preset: the musket taken by its butt with
 *   the left hand.
 * - `SEIZE`: The seize preset: the musket taken by its grip with the right hand.
 * - `SHOULDER_ARMS`: The shoulder arms preset: the musket presented at the
 *   shoulder carriage in the left hand, one hand on it.
 * - `BITE_CARTRIDGE`: The bite cartridge preset: the end of the cartridge brought
 *   to the mouth.
 * - `COVER_VENT`: The cover vent preset: the fingertips held on the gun's vent.
 *
 * Lexicon rows and tables, the shipped data the laws and the chain read:
 *
 * - `HUMAN_DRILL_CADENCES`: The drill cadences and paces by regulation, steps a
 *   minute and metres.
 *
 * A member here is the shipped law, preset or row itself, typed by its public
 * contract and never wrapped, so its parameters, units, frames and refusals are
 * those its own comment states. The family's shared model and each law's
 * parameters are declared by {@link IAutoMovieMotionHumanMilitaryDrill} in
 * `@automovie/interface`.
 */
export namespace AutoMovieMotionHumanMilitaryDrill {
  /**
   * The drill cadences and paces by regulation, steps a minute and metres.
   *
   * - `british1792`: ordinary time 75, quick time 108 and quickest (wheeling)
   *   time 120 on a 30-inch (0.762 m) pace: Dundas's Rules and Regulations
   *   (1792) as reproduced by the Hamilton Papers' annotations
   *   (founders.archives.gov, Hamilton 01-24-02-0270 and -0384) and the
   *   Napoleonic infantry march rates compiled by Rod's Wargaming; provisional
   *   until the regulation's text is read.
   * - `french1791`: ordinary 76 and accelerated 100 on two French feet (0.65 m):
   *   the Règlement of 1 August 1791 as reported in the Vicomte de Noailles's
   *   letter to Hamilton (1800); provisional until its text is read.
   * - `us2021`: quick time 120 and double time 180 on 30 inches: US Army TC
   *   3-21.5, Drill and Ceremonies, the march's own `HumanGait.MARCH` and
   *   `HumanGait.DOUBLE`.
   *
   * `HumanGait.march` reads a row by its `regulation` and its time by name; the
   * pace is every marcher's, as a regulation prescribes one step to all.
   */
  export const HUMAN_DRILL_CADENCES: Readonly< Record< IAutoMovieMotionHumanDrillRegulation.Name, IAutoMovieMotionHumanDrillRegulation > > =
    HUMAN_DRILL_CADENCESSource;

  /**
   * The hook preset: a hook thrown by the lead hand. The `hook` row of
   * `HumanDrill` reads it, so the row and the preset share one value.
   */
  export const HOOK: IAutoMovieMotionHumanMilitaryDrill.IPunchPreset =
    HUMAN_MILITARY_DRILL_HOOK;

  /**
   * The uppercut preset: an uppercut thrown by the rear hand. The `uppercut`
   * row of `HumanDrill` reads it, so the row and the preset share one value.
   */
  export const UPPERCUT: IAutoMovieMotionHumanMilitaryDrill.IPunchPreset =
    HUMAN_MILITARY_DRILL_UPPERCUT;

  /**
   * The front kick preset: a push kick of the lead leg. The `frontKick` row of
   * `HumanDrill` reads it, so the row and the preset share one value.
   */
  export const FRONT_KICK: IAutoMovieMotionHumanMilitaryDrill.IKickPreset =
    HUMAN_MILITARY_DRILL_FRONT_KICK;

  /**
   * The aim preset: a point held for 1.5 s. The `aim` row of `HumanDrill` reads
   * it, so the row and the preset share one value.
   */
  export const AIM: IAutoMovieMotionHumanMilitaryDrill.IAimPreset =
    HUMAN_MILITARY_DRILL_AIM;

  /**
   * The take firelock preset: the musket taken by its butt with the left hand.
   * The `takeFirelock` row of `HumanMusketDrill` reads it, so the row and the
   * preset share one value.
   */
  export const TAKE_FIRELOCK: IAutoMovieMotionHumanMilitaryDrill.IFirelockGripPreset =
    HUMAN_MILITARY_DRILL_TAKE_FIRELOCK;

  /**
   * The seize preset: the musket taken by its grip with the right hand. The
   * `seize` row of `HumanMusketDrill` reads it, so the row and the preset share
   * one value.
   */
  export const SEIZE: IAutoMovieMotionHumanMilitaryDrill.IFirelockGripPreset =
    HUMAN_MILITARY_DRILL_SEIZE;

  /**
   * The shoulder arms preset: the musket presented at the shoulder carriage in
   * the left hand, one hand on it. The `shoulderArms` row of `HumanMusketDrill`
   * reads it, so the row and the preset share one value.
   */
  export const SHOULDER_ARMS: IAutoMovieMotionHumanMilitaryDrill.IShoulderArmsPreset =
    HUMAN_MILITARY_DRILL_SHOULDER_ARMS;

  /**
   * The bite cartridge preset: the end of the cartridge brought to the mouth.
   * The `biteCartridge` row of `HumanMusketDrill` reads it, so the row and the
   * preset share one value.
   */
  export const BITE_CARTRIDGE: IAutoMovieMotionHumanMilitaryDrill.IBiteCartridgePreset =
    HUMAN_MILITARY_DRILL_BITE_CARTRIDGE;

  /**
   * The cover vent preset: the fingertips held on the gun's vent. The
   * `coverVent` row of `HumanGunDrill` reads it, so the row and the preset
   * share one value.
   */
  export const COVER_VENT: IAutoMovieMotionHumanMilitaryDrill.ICoverVentPreset =
    HUMAN_MILITARY_DRILL_COVER_VENT;
}
