import type { ILimbKey } from "./ILimbKey";
import type { PostureBend } from "./PostureBend";
import { leggedArticulation } from "./leggedArticulation";

export interface IPostureLimb<Link extends string> {
  id: string;
  parent: Link;
  links: readonly Link[];
  keys: readonly ILimbKey[];
  close: ReturnType<typeof leggedArticulation.prepareClose>;
  bend: PostureBend | null;
}
