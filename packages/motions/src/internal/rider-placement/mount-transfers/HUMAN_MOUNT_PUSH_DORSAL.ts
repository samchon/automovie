import { AutoMovieEngineAnkleDorsiflexion } from "@automovie/engine";

/*
 * The legs of getting onto a high seat (`HumanMountOn`) in closed form: the
 * pushing foot's heel rolling up over its ball, the knee's pole as a foot
 * swings to its rest, and the toes turned down on a foot that bears nothing.
 * Each reads the ankle's bend off the two-link leg bent in the plane of its
 * pole, the plane the limb fit bends the knee in, so the ankle the verdicts
 * read stays within what it holds.
 */
/**
 * How far an ankle may dorsiflex off the floor before its foot turns,
 * degrees: a weightless ankle's range less a margin, so the foot stays within
 * it (`AutoMovieEngineAnkleDorsiflexion.unloaded`, provisional margin).
 */
export const HUMAN_MOUNT_PUSH_DORSAL: number = AutoMovieEngineAnkleDorsiflexion.unloaded - 3;
