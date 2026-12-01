/*
 * Whether a scaffold output path comes from the `instructions` layer: the root
 * `AGENTS.md` and the `.agents/` tree. These are the only files `create`
 * writes that AutoMovie keeps owning after installation. Every path of the
 * `production` and `workspace` layers and every generated configuration file
 * belongs to the project once written.
 */
export function isInstruction(relative: string): boolean {
  return relative === "AGENTS.md" || relative.startsWith(".agents/");
}
