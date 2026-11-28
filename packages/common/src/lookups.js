/**
 * The cross-service replacement for Mongoose populate().
 *
 * A service stores only ids of records another service owns. To answer with
 * the same shape populate() produced, it batch-loads those records over the
 * owner's internal API and swaps each id for the selected fields.
 *
 *   await attachRefs(payments, [
 *     { path: "nurse", select: "name email image", load: (ids) => identity.nurses(ids) },
 *     { path: "job",   select: "title location",   load: (ids) => jobs.byIds(ids) },
 *   ]);
 *
 * `load(ids)` resolves to a Map of id -> record. A missing record becomes null
 * (as populate does); a document without the path is left untouched.
 */
export async function attachRefs(docs, specs) {
  const plain = docs.map((doc) => (typeof doc?.toJSON === "function" ? doc.toJSON() : doc));

  const loaded = await Promise.all(
    specs.map(({ path, load }) => {
      const ids = [...new Set(plain.map((doc) => doc[path]).filter(Boolean).map(String))];
      return ids.length ? load(ids) : new Map();
    }),
  );

  specs.forEach(({ path, select }, index) => {
    const fields = select.split(/\s+/).filter(Boolean);
    const records = loaded[index];
    for (const doc of plain) {
      if (doc[path] == null) continue;
      const record = records.get(String(doc[path]));
      if (!record) {
        doc[path] = null;
        continue;
      }
      const picked = { _id: String(record._id) };
      for (const field of fields) if (record[field] !== undefined) picked[field] = record[field];
      doc[path] = picked;
    }
  });

  return plain;
}
