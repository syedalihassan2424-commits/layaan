import type { BodyMeasurements, CustomMeasurements, CustomerMeasurements, MeasurementErrors, MeasurementField, MeasurementGroup, TrouserMeasurements } from "@/types/measurements";

/** Each field's label and a typical value in inches, used as the input placeholder. */
export const bodyFields: ReadonlyArray<{ key: keyof BodyMeasurements; label: string; example: string }> = [
  { key: "shoulder", label: "Shoulder", example: "15" },
  { key: "bust", label: "Bust", example: "36" },
  { key: "waist", label: "Waist", example: "30" },
  { key: "hips", label: "Hips", example: "38" },
  { key: "length", label: "Length", example: "42" },
  { key: "armhole", label: "Armhole", example: "17" },
  { key: "biceps", label: "Biceps", example: "11" },
  { key: "elbow", label: "Elbow", example: "10" },
  { key: "sleevesLength", label: "Sleeve length", example: "22" },
  { key: "wrist", label: "Wrist", example: "6.5" },
];

export const trouserFields: ReadonlyArray<{ key: keyof TrouserMeasurements; label: string; example: string }> = [
  { key: "naturalWaist", label: "Natural waist", example: "30" },
  { key: "hip", label: "Hip", example: "40" },
  { key: "thigh", label: "Thigh", example: "22" },
  { key: "knee", label: "Knee", example: "15" },
  { key: "frontRise", label: "Front rise", example: "11" },
  { key: "backRise", label: "Back rise", example: "15" },
  { key: "inseam", label: "Inseam", example: "29" },
  { key: "trouserLength", label: "Trouser length", example: "40" },
];

export const fieldsFor = (group: MeasurementGroup) => (group === "body" ? bodyFields : trouserFields);

export const emptyMeasurements: CustomerMeasurements = {
  dress: "",
  body: {
    shoulder: "",
    bust: "",
    waist: "",
    hips: "",
    length: "",
    armhole: "",
    biceps: "",
    elbow: "",
    sleevesLength: "",
    wrist: "",
  },
  trouser: {
    naturalWaist: "",
    hip: "",
    thigh: "",
    knee: "",
    frontRise: "",
    backRise: "",
    inseam: "",
    trouserLength: "",
  },
};

/** Largest plausible measurement, in inches. */
export const MAX_MEASUREMENT = 120;

function measurementError(raw: string): string | undefined {
  if (!raw.trim()) return "Enter this measurement.";
  const value = Number(raw);
  if (!Number.isFinite(value) || value <= 0) return "Enter a number greater than 0.";
  if (value > MAX_MEASUREMENT) return `Enter a measurement of ${MAX_MEASUREMENT} in or less.`;
  return undefined;
}

export function validateMeasurements(values: CustomerMeasurements): MeasurementErrors {
  const errors: MeasurementErrors = {};
  if (!values.dress) errors.dress = "Select a dress.";
  for (const group of ["body", "trouser"] as const) {
    const measurements = Object.entries(values[group]) as Array<[string, string]>;
    for (const [field, raw] of measurements) {
      const error = measurementError(raw);
      if (error) errors[`${group}.${field}` as keyof MeasurementErrors] = error;
    }
  }
  return errors;
}

// ---------------------------------------------------------------------------------------------
// Custom size (made to measure): the customer enters the measurements the store owner chose for
// the product in the CRM. Offered alongside the product's standard sizes, never instead of them.
// ---------------------------------------------------------------------------------------------

/** Size recorded on a bag line or order item when the customer entered their own measurements. */
export const CUSTOM_SIZE = "Custom";

/** Longest sizing note a customer can add to a custom-size piece. */
export const MAX_SIZING_NOTES = 1000;

/** What the custom size form edits: the raw text of each field, keyed by field key. */
export type CustomMeasurementDraft = Record<string, string>;

/** Fields in form order, split into their sections (in order of first appearance). */
export function groupFields(fields: readonly MeasurementField[]): Array<{ group: string; fields: MeasurementField[] }> {
  const out: Array<{ group: string; fields: MeasurementField[] }> = [];
  for (const f of fields) {
    const g = out.find((x) => x.group === f.group) ?? out[out.push({ group: f.group, fields: [] }) - 1]!;
    g.fields.push(f);
  }
  return out;
}

/** Standard sizes the custom form can start from: those with a size-chart value, in the given order. */
export function baseSizes(fields: readonly MeasurementField[], order: readonly string[] = []): string[] {
  const sizes = new Set(fields.flatMap((f) => Object.keys(f.base ?? {})));
  const ordered = order.filter((s) => sizes.has(s));
  return [...ordered, ...[...sizes].filter((s) => !ordered.includes(s))];
}

/** The draft for "start from size M": each measurement's chart value for that size (others kept). */
export function draftFromSize(fields: readonly MeasurementField[], size: string, current: CustomMeasurementDraft = {}): CustomMeasurementDraft {
  const next = { ...current };
  for (const f of fields) {
    const v = f.base?.[size];
    if (v !== undefined) next[f.key] = String(v);
  }
  return next;
}

/** Errors keyed by field key, in form order. Optional fields may be left blank. */
export function validateCustomMeasurements(fields: readonly MeasurementField[], draft: CustomMeasurementDraft): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const f of fields) {
    const raw = draft[f.key] ?? "";
    if (!f.required && !raw.trim()) continue;
    const error = measurementError(raw);
    if (error) errors[f.key] = error;
  }
  return errors;
}

/** Numeric measurements for a valid draft: the product's fields only, blank optional ones left out. */
export function toCustomMeasurements(fields: readonly MeasurementField[], draft: CustomMeasurementDraft): CustomMeasurements {
  const out: CustomMeasurements = {};
  for (const f of fields) {
    const raw = (draft[f.key] ?? "").trim();
    if (raw) out[f.key] = Number(raw);
  }
  return out;
}

const plausible = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v > 0 && v <= MAX_MEASUREMENT;

/**
 * Flattens measurements saved before fields were configurable ({body: {...}, trouser: {...}})
 * into the current shape ({bust: 36, ...}); current measurements are returned as they are.
 */
export function flattenMeasurements(value: unknown): Record<string, unknown> | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (typeof v === "object" && v !== null && !Array.isArray(v)) Object.assign(out, v);
    else out[k] = v;
  }
  return out;
}

/** True when measurements are complete and plausible for the fields (guards localStorage and orders). */
export function isValidCustomMeasurements(fields: readonly MeasurementField[], value: unknown): value is CustomMeasurements {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  const keys = new Set(fields.map((f) => f.key));
  if (Object.keys(record).length === 0 || Object.keys(record).some((k) => !keys.has(k))) return false;
  return fields.every((f) => (record[f.key] === undefined ? !f.required : plausible(record[f.key])));
}

/** Stable short id for a set of measurements (and notes), so different ones become separate bag lines. */
export function measurementsKey(m: CustomMeasurements, notes = ""): string {
  const text = Object.keys(m)
    .sort()
    .map((k) => `${k}=${m[k]}`)
    .join(",") + (notes ? `|${notes}` : "");
  let hash = 5381;
  for (let i = 0; i < text.length; i++) hash = ((hash << 5) + hash + text.charCodeAt(i)) >>> 0;
  return hash.toString(36);
}

const humanise = (k: string) => k.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase());
const LEGACY_LABELS: Record<string, string> = Object.fromEntries([...bodyFields, ...trouserFields].map((f) => [f.key, f.label]));

/**
 * Measurements of a bag line or order item for display, grouped into sections. Uses the field
 * labels saved with the order (or the product's current fields), and reads older grouped orders.
 */
export function measurementRows(measurements: unknown, fields?: readonly MeasurementField[] | null): Array<{ group: string; rows: Array<{ key: string; label: string; value: number }> }> {
  const record = typeof measurements === "object" && measurements !== null && !Array.isArray(measurements) ? (measurements as Record<string, unknown>) : null;
  if (!record) return [];
  const sections: Array<{ group: string; rows: Array<{ key: string; label: string; value: number }> }> = [];
  const push = (group: string, key: string, label: string, value: unknown) => {
    if (typeof value !== "number") return;
    const s = sections.find((x) => x.group === group) ?? sections[sections.push({ group, rows: [] }) - 1]!;
    s.rows.push({ key, label, value });
  };
  if (fields?.length) {
    const flat = flattenMeasurements(record) ?? {};
    for (const f of fields) push(f.group, f.key, f.label, flat[f.key]);
    for (const [k, v] of Object.entries(flat)) if (!fields.some((f) => f.key === k)) push("", k, LEGACY_LABELS[k] ?? humanise(k), v);
    return sections;
  }
  for (const [k, v] of Object.entries(record)) {
    if (typeof v === "object" && v !== null) {
      const group = k === "body" ? "Upper body" : k === "trouser" ? "Trouser" : humanise(k);
      for (const [ik, iv] of Object.entries(v as Record<string, unknown>)) push(group, ik, LEGACY_LABELS[ik] ?? humanise(ik), iv);
    } else push("", k, LEGACY_LABELS[k] ?? humanise(k), v);
  }
  return sections;
}
