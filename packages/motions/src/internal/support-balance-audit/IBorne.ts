import type {
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanAuditBalanceContact } from "./IHumanAuditBalanceContact";

export interface IBorne {
  contact: IHumanAuditBalanceContact;
  patch: (bones: IAutoMovieResolvedBones) => IAutoMovieVector3;
}
