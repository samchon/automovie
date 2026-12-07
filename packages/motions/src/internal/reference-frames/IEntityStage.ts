import type { IEntityBinding } from "./IEntityBinding";
import type { IEntityReader } from "./IEntityReader";

/** Bind an authored frame target to the current frame scope. */
export type IEntityStage = (binding: IEntityBinding) => IEntityReader;
