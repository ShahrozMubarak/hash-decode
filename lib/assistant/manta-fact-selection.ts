/**
 * Standalone, dependency-free defensive validator for selecting public fact IDs
 * from an untrusted, already-parsed model response.
 *
 * Security contract:
 * - Only accepts exact plain-object JSON shape: `{ factIds: string[] }`
 * - Rejects inherited, null, class, and non-plain prototypes
 * - Rejects extra own keys (including `"__proto__"`, non-enumerable keys, symbols)
 * - Rejects getter/accessor properties without invoking them
 * - Rejects sparse arrays, subclassed arrays, and extra array properties
 * - Enforces strict length bounds (1..3 IDs, 1..64 chars per ID)
 * - Enforces strict ID syntax and rejects duplicates
 * - Requires exact membership in the caller's per-request public allowlist `Set`
 * - Never returns or renders arbitrary model-generated text
 */

export const MIN_FACT_IDS = 1;
export const MAX_FACT_IDS = 3;
export const MAX_FACT_ID_LENGTH = 64;

/**
 * Strict lowercase ASCII identifier format:
 * starts with [a-z0-9], followed by 0..63 chars of [a-z0-9_-].
 * Rejects whitespace, uppercase, punctuation, path chars, control chars,
 * HTML/script characters, and leading underscores/hyphens (including `__proto__`).
 */
export const FACT_ID_PATTERN = /^[a-z0-9][a-z0-9_-]{0,63}$/;

export type FactSelectionCandidate = {
  factIds: string[];
};

const EXPECTED_KEY = "factIds";

const objectGetPrototypeOf = Object.getPrototypeOf;
const objectGetOwnPropertyDescriptor = Object.getOwnPropertyDescriptor;
const reflectOwnKeys = Reflect.ownKeys;
const arrayIsArray = Array.isArray;
const setPrototypeHas = Set.prototype.has;
const setPrototypeSizeGetter = objectGetOwnPropertyDescriptor(
  Set.prototype,
  "size",
)?.get;

function isPlainJsonObject(value: unknown): value is Record<PropertyKey, unknown> {
  if (typeof value !== "object" || value === null || arrayIsArray(value)) {
    return false;
  }
  return objectGetPrototypeOf(value) === Object.prototype;
}

function isPlainArray(value: unknown): value is unknown[] {
  return arrayIsArray(value) && objectGetPrototypeOf(value) === Array.prototype;
}

function isPlainSet(value: unknown): value is ReadonlySet<string> {
  return (
    typeof value === "object" &&
    value !== null &&
    objectGetPrototypeOf(value) === Set.prototype &&
    typeof setPrototypeSizeGetter === "function"
  );
}

function isValidFactId(value: unknown): value is string {
  if (typeof value !== "string") {
    return false;
  }
  if (value.length === 0 || value.length > MAX_FACT_ID_LENGTH) {
    return false;
  }
  return FACT_ID_PATTERN.test(value);
}

/**
 * Validates an untrusted parsed model response candidate against an exact
 * per-request allowlist of already-published, visibility-checked public fact IDs.
 *
 * Returns a fresh array containing 1 to 3 unique validated IDs, or `null` if
 * any invariant fails.
 */
function validatePublicFactIdsInternal(
  candidate: unknown,
  allowedPublicFactIds: ReadonlySet<string>,
): string[] | null {
  if (!isPlainSet(allowedPublicFactIds)) {
    return null;
  }

  const allowlistSize = setPrototypeSizeGetter!.call(allowedPublicFactIds) as number;
  if (allowlistSize === 0) {
    return null;
  }

  if (!isPlainJsonObject(candidate)) {
    return null;
  }

  // Reject missing keys, extra keys, non-enumerable keys, symbol keys,
  // and own `"__proto__"` data properties created by JSON.parse.
  const ownKeys = reflectOwnKeys(candidate);
  if (ownKeys.length !== 1 || ownKeys[0] !== EXPECTED_KEY) {
    return null;
  }

  // Inspect descriptor before reading to avoid invoking accessor getters.
  const factIdsDescriptor = objectGetOwnPropertyDescriptor(candidate, EXPECTED_KEY);
  if (
    !factIdsDescriptor ||
    !factIdsDescriptor.enumerable ||
    typeof factIdsDescriptor.get === "function" ||
    typeof factIdsDescriptor.set === "function"
  ) {
    return null;
  }

  const rawFactIds = factIdsDescriptor.value;
  if (!isPlainArray(rawFactIds)) {
    return null;
  }

  const length = rawFactIds.length;
  if (length < MIN_FACT_IDS || length > MAX_FACT_IDS) {
    return null;
  }

  // Reject sparse arrays and arrays with extra string or symbol properties.
  const arrayKeys = reflectOwnKeys(rawFactIds);
  if (arrayKeys.length !== length + 1) {
    return null;
  }

  const selected: string[] = [];
  const seen = new Set<string>();

  for (let i = 0; i < length; i++) {
    const indexKey = String(i);
    const elementDescriptor = objectGetOwnPropertyDescriptor(rawFactIds, indexKey);
    if (
      !elementDescriptor ||
      !elementDescriptor.enumerable ||
      typeof elementDescriptor.get === "function" ||
      typeof elementDescriptor.set === "function"
    ) {
      return null;
    }

    const id = elementDescriptor.value;
    if (!isValidFactId(id)) {
      return null;
    }

    if (seen.has(id)) {
      return null;
    }

    if (!setPrototypeHas.call(allowedPublicFactIds, id)) {
      return null;
    }

    seen.add(id);
    selected.push(id);
  }

  return selected;
}

// Wrapper added during integration: malformed proxies or invalid Set receivers fail closed.
export function selectPublicFactIds(candidate: unknown, allowedPublicFactIds: ReadonlySet<string>): string[] | null {
  try { return validatePublicFactIdsInternal(candidate, allowedPublicFactIds); } catch { return null; }
}
