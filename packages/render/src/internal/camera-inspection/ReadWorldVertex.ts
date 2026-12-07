import { Vector3 } from "three";

/** Write one drawn vertex's world position into `target`. */
export type ReadWorldVertex = (vertex: number, target: Vector3) => void;
