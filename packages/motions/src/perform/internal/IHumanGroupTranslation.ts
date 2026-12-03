import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanGroupCurveCells as ICurveCells } from "./IHumanGroupCurveCells";

interface ITranslation extends ICurveCells {
  offset: (time: number) => IAutoMovieVector3;
}

export type { ITranslation as IHumanGroupTranslation };
