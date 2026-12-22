import type { IContactPoser } from "./IContactPoser";

/** Bind one shared mesh projector to a pose reader. */
export interface IContactBinding {
  (): IContactPoser;
}
