import { EQUINE_GAIT_TABLE } from "./EQUINE_GAIT_TABLE";
import type { AutoMovieMotionQuadrupedGait } from "../../primitives/legged/quadruped/AutoMovieMotionQuadrupedGait";
import { CAMEL_GAIT_TABLE } from "./CAMEL_GAIT_TABLE";
import { CAT_GAIT_TABLE } from "./CAT_GAIT_TABLE";
import { DEER_GAIT_TABLE } from "./DEER_GAIT_TABLE";
import { DOG_GAIT_TABLE } from "./DOG_GAIT_TABLE";
import { OX_GAIT_TABLE } from "./OX_GAIT_TABLE";

/** Each kind's gait table. */
export const QUADRUPED_GAIT_TABLES: Readonly<
  Record<AutoMovieMotionQuadrupedGait.Kind, AutoMovieMotionQuadrupedGait.ITable>
> = {
  horse: EQUINE_GAIT_TABLE,
  pony: EQUINE_GAIT_TABLE,
  donkey: EQUINE_GAIT_TABLE,
  mule: EQUINE_GAIT_TABLE,
  dog: DOG_GAIT_TABLE,
  cat: CAT_GAIT_TABLE,
  ox: OX_GAIT_TABLE,
  camel: CAMEL_GAIT_TABLE,
  deer: DEER_GAIT_TABLE,
};
