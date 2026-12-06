import type { IHumanMountFoot } from "./IHumanMountFoot";

/*
 * Where each foot ends on a high seat (`HumanMountOn`): on its rest when the
 * seated leg reaches it, on the floor when the hanging leg would pass it,
 * hanging under a thigh in the direction `HumanMount.HANG` gives otherwise.
 */
/**
 * Where a foot ends and what bears it there.
 */
export interface IHumanMountPlacePlace {
  /**
   * The foot's final placement.
   */
  foot: IHumanMountFoot;

  /**
   * Whether it bears on a rest or the floor there.
   */
  rests: boolean;

  /**
   * Whether the leg reaches the seat's declared footrest.
   */
  tread: boolean;

  /**
   * The height of what bears it, world metres.
   */
  height: number;
}
