import {
  prepareHumanColliderDistanceShape,
} from "./prepareHumanColliderDistanceShape";

type IShapes = readonly ReturnType<typeof prepareHumanColliderDistanceShape>[];

export type { IShapes as IHumanColliderDistanceShapes };
