/**
 * The scopes in which a name of a staging is looked up, from the inside, and its path there.
 *
 * A plain name passes by the scopes with a label, and `@label/id` means those of that label alone.
 * Each `../` leaves one of them.
 */
export function scopesOfName<Scope extends { readonly label?: string | undefined }>(
  name: string,
  around: readonly Scope[],
): { readonly scopes: readonly Scope[]; readonly path: readonly string[] } {
  const written: readonly string[] = name.split("/");
  const label: string | undefined = written[0]!.startsWith("@") ? written[0]!.slice(1) : undefined;
  const steps: readonly string[] = label === undefined ? written : written.slice(1);
  const out: number = steps.findIndex((step) => step !== "..");
  return { scopes: around.filter((one) => one.label === label).slice(out), path: steps.slice(out) };
}
