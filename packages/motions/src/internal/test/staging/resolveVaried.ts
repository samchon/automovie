/**
 * A declaration in which each table gives the value of one of its rows and each draw its mean.
 *
 * A name that then binds a plain number gives that number, as a literal has no name. So a varying
 * declaration can be compared with the literal one, and a number of it can be read by `numberOf`.
 *
 * @param row Index of the row in every table.
 */
export function resolveVaried<Declaration>(declaration: Declaration, row: number): Declaration {
  return JSON.parse(JSON.stringify(declaration), (_key, one) => {
    if (typeof one !== "object" || one === null) return one;
    if (one.type === "table" && Array.isArray(one.rows)) return one.rows[row].value;
    if (one.type === "drawn") return one.mean;
    return one.type === "shared" && typeof one.number === "number" ? one.number : one;
  });
}
