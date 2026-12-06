import type { IPlaygroundRefusal } from "../../playground/structures/IPlaygroundRefusal";
import type { ITake } from "./ITake";

/** What computing a composition gives. */
export type ITakeResult =
  | {
      /** The composition plans. */
      kind: "take";

      /** Its take. */
      take: ITake;
    }
  | {
      /** The packages refused it. */
      kind: "refusal";

      /** Why, in their words. */
      refusal: IPlaygroundRefusal;
    };
