import { simulateRigidScene } from "../../internal/dynamics/simulateRigidScene";

/** Fixed-step integration and measured world contact impulses. */
export namespace AutoMoviePhysicsSimulation {
  /** Retain the completed prefix when a later step leaves the admitted domain. */
  export const solve: typeof simulateRigidScene = simulateRigidScene;
}
