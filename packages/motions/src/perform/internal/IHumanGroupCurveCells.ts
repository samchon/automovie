import type { IHumanGroupTranslationCell as ITranslationCell } from "./IHumanGroupTranslationCell";

interface ICurveCells {
  keys: readonly number[];
  cell: (time: number) => ITranslationCell;
}

export type { ICurveCells as IHumanGroupCurveCells };
