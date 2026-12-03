import type {
  HumanHandFrameWorldBone as WorldBone,
} from "./HumanHandFrameWorldBone";

/*
 * Current rigid world frames read by both complete and point-only hand queries.
 */
type Bones = readonly (WorldBone | undefined)[];

export type { Bones as HumanHandFrameBoneReaders };
