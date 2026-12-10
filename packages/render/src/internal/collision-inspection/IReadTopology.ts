import type { ICollisionTopology } from "./ICollisionTopology";

/** Read a bound geometry's current topology, reusing the latest reading. */
export type IReadTopology = () => ICollisionTopology | null;
