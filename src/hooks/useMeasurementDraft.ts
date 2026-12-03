// Measurements a customer is still entering, per product, so they survive moving between the
// product page and quick view, other pages and reloads. Kept for this visit only (sessionStorage),
// since body measurements are personal; once added to the bag they are stored with the bag line.
import { useCallback } from "react";
import { createLocalStore, isRecord } from "@/utils/localStore";
import { MAX_SIZING_NOTES, type CustomMeasurementDraft } from "@/utils/measurements";

export interface MeasurementDraftEntry {
  /** Whether "Custom size" is chosen (rather than a standard size). */
  custom: boolean;
  /** Raw text per measurement, keyed by the product's field keys. */
  draft: CustomMeasurementDraft;
  /** The customer's own sizing notes for the atelier. */
  notes: string;
  /** Standard size whose size-chart values the customer started from, if any. */
  baseSize: string;
}

export const MEASUREMENT_DRAFTS_KEY = "layaan-demo-measurement-drafts";
const emptyEntry: MeasurementDraftEntry = { custom: false, draft: {}, notes: "", baseSize: "" };

function parseDraft(raw: unknown): CustomMeasurementDraft {
  if (!isRecord(raw)) return {};
  const out: CustomMeasurementDraft = {};
  for (const [k, v] of Object.entries(raw).slice(0, 60)) {
    // Older drafts were grouped ({body: {...}, trouser: {...}}): flatten them.
    if (isRecord(v)) Object.assign(out, parseDraft(v));
    else if (typeof v === "string" && /^[A-Za-z][A-Za-z0-9]{0,39}$/.test(k)) out[k] = v.slice(0, 12);
  }
  return out;
}

export function parseDrafts(raw: unknown): Record<string, MeasurementDraftEntry> {
  if (!isRecord(raw)) return {};
  const out: Record<string, MeasurementDraftEntry> = {};
  for (const [id, entry] of Object.entries(raw).slice(0, 50)) {
    if (!isRecord(entry)) continue;
    out[id] = {
      custom: entry.custom === true,
      draft: parseDraft(entry.draft),
      notes: typeof entry.notes === "string" ? entry.notes.slice(0, MAX_SIZING_NOTES) : "",
      baseSize: typeof entry.baseSize === "string" ? entry.baseSize.slice(0, 20) : "",
    };
  }
  return out;
}

export const measurementDraftStore = createLocalStore<Record<string, MeasurementDraftEntry>>(MEASUREMENT_DRAFTS_KEY, parseDrafts, {}, "session");

export function useMeasurementDraft(productId: string) {
  const entry = measurementDraftStore.use()[productId] ?? emptyEntry;
  const update = useCallback(
    (fn: (prev: MeasurementDraftEntry) => MeasurementDraftEntry) => measurementDraftStore.set((all) => ({ ...all, [productId]: fn(all[productId] ?? emptyEntry) })),
    [productId],
  );
  return [entry, update] as const;
}
