import type { IAutoMovieMotionHumanAuditMotion } from "@automovie/interface";

import { prepareJudged as humanPhysicsPrepareJudged } from "../law/human-physics/prepareJudged";

export interface ISampledInterval {
  span: IAutoMovieMotionHumanAuditMotion.ISpan;
  judged: ReturnType<typeof humanPhysicsPrepareJudged>;
  from: number;
  to: number;
}
