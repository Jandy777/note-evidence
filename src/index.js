import * as core from './organization.js';

export const MAX_SOURCE_BYTES = 1_048_576;
function ensureSource(source) {
  if (typeof source !== 'string') throw new TypeError('Source must be text.');
  if (Buffer.byteLength(source, 'utf8') > MAX_SOURCE_BYTES) {
    throw new RangeError('Source exceeds the 1 MiB UTF-8 limit.');
  }
}
function ensureDate(created) {
  if (typeof created !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(created)) {
    throw new TypeError('Reference date must be YYYY-MM-DD.');
  }
  const date = new Date(created);
  if (!Number.isFinite(+date) || date.toISOString().slice(0, 10) !== created) {
    throw new TypeError('Reference date must be a valid calendar day.');
  }
}

export function classify(source, created) {
  ensureSource(source);
  ensureDate(created);
  return core.classify(source, created);
}

export const relationship = core.relationship;
export const refine = core.refine;

export async function refineWithContext(base, value, item, findTarget) {
  if (!item || typeof item.id !== 'string' || !item.id) {
    throw new TypeError('Item must have a nonempty string ID and source text.');
  }
  if (typeof findTarget !== 'function') {
    throw new TypeError('findTarget must be a caller-authorized lookup function.');
  }
  ensureSource(item.source);
  return core.refineWithContext(base, value, item, async (id) => {
    const result = await findTarget(id);
    if (result == null) return null;
    ensureSource(result.source);
    return result;
  });
}
