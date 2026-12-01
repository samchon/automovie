/** A value binding a source imports. */
export interface ISourceImportBinding {
  /** The exported name it binds, `default`, or `*` for a module namespace. */
  imported: string;

  /** The module specifier as written. */
  specifier: string;
}
