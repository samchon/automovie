import { placeBox } from "./placeBox";

/** Fixed level support whose top lies at world height zero. */
export const GROUND = placeBox({ id: "ground", half: { x: 4, y: 0.5, z: 4 }, mass: null, at: { x: 0, y: -0.5, z: 0 } });
