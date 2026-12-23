import { AutoMovieRenderInspectionEffect } from "../../scene/inspection/AutoMovieRenderInspectionEffect";
import type { IInspectionChange } from "./IInspectionChange";
import type { IInspectionLedger } from "./IInspectionLedger";

/**
 * Keep what an inspection changed and how to undo it.
 *
 * A change without declared effects is refused, so a forgotten declaration is
 * an error and never a reading of the changed scene.
 *
 * @reference OpenUSD, `pxr/imaging/hd/changeTracker.h`, `HdChangeTracker::RprimDirtyBits`: one bit for each kind of change, combined by OR.
 */
export function createInspectionLedger(): IInspectionLedger {
  const known: number =
    AutoMovieRenderInspectionEffect.APPEARANCE |
    AutoMovieRenderInspectionEffect.SCREEN;
  const changes: IInspectionChange[] = [];
  const undo: (() => void)[] = [];
  return {
    change: (change: IInspectionChange): void => {
      undo.push(change.restore);
      if (change.effects === 0 || (change.effects & ~known) !== 0)
        throw new Error(
          `Inspection operation "${change.id}" declares the effects ${change.effects}, which name no change of a scene`,
        );
      changes.push(change);
    },
    own: (release: () => void): void => {
      undo.push(release);
    },
    effects: (): number =>
      changes.reduce(
        (bits: number, { effects, active }: IInspectionChange): number =>
          active === undefined || active() ? bits | effects : bits,
        0,
      ),
    steps: (): (() => void)[] => [...undo].reverse(),
    clear: (): void => {
      changes.length = 0;
      undo.length = 0;
    },
  };
}
