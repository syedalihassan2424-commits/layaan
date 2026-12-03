import clsx from "clsx";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useId } from "react";
import type { CustomMeasurements, CustomSizeOptions, MeasurementField } from "@/types/measurements";
import { baseSizes, CUSTOM_SIZE, groupFields, MAX_MEASUREMENT, MAX_SIZING_NOTES, measurementRows, type CustomMeasurementDraft } from "@/utils/measurements";
import { ease } from "@/utils/motion";
import { Icon } from "../ui/Icon";
import { Field, fieldAria } from "./controls";

/** "Size M", or "Custom size" for a made-to-measure line. */
export const formatLineSize = (size: string) => (size === CUSTOM_SIZE ? "Custom size" : `Size ${size}`);

/** Id of a measurement input, so the purchase panel can focus the first invalid field. */
export const measurementInputId = (prefix: string, key: string) => `${prefix}-${key}`;

/**
 * "Custom size (made to measure)": shown with the standard sizes when the store owner offers it.
 * Choosing it reveals the measurements the owner asks for on this product, their sizing
 * instructions, and a notes box for the customer's own requests.
 */
export function CustomSizeSelector({
  options,
  idPrefix,
  selected,
  onSelect,
  draft,
  onChange,
  notes,
  onNotesChange,
  errors,
  optionError,
  standalone,
  leadTime,
  sizes = [],
  baseSize = "",
  onBaseSize,
}: {
  options: CustomSizeOptions;
  idPrefix: string;
  selected: boolean;
  onSelect: () => void;
  draft: CustomMeasurementDraft;
  onChange: (key: string, value: string) => void;
  notes: string;
  onNotesChange: (value: string) => void;
  /** Keyed by field key. */
  errors: Record<string, string>;
  optionError?: string | undefined;
  /** True when the product has no standard sizes, so this is the only way to order it. */
  standalone: boolean;
  /** e.g. "3–4 weeks". */
  leadTime: string;
  /** The product's standard sizes, in order (orders the "start from size" choices). */
  sizes?: readonly string[];
  /** Size whose size-chart values the form was filled from. */
  baseSize?: string;
  onBaseSize?: (size: string) => void;
}) {
  const reduce = useReducedMotion();
  const auto = useId();
  const errorId = `${auto}-error`;
  const notesId = `${idPrefix}-notes`;
  const sections = groupFields(options.fields);
  const errorCount = Object.keys(errors).length;
  const optionalCount = options.fields.filter((f) => !f.required).length;
  // Size-chart products: the customer starts from a standard size and edits its chart values.
  const startSizes = baseSizes(options.fields, sizes);

  return (
    <div>
      <fieldset aria-describedby={optionError ? errorId : undefined}>
        <legend className={clsx("nav-caps flex min-h-8 items-center", standalone ? "mb-3" : "mb-2 w-full gap-3")}>
          {standalone ? (
            <>Size{selected && <span className="ml-2 tracking-normal text-muted normal-case">— custom</span>}</>
          ) : (
            <>
              <span aria-hidden className="h-px flex-1 bg-line" />
              <span className="tracking-[0.14em] text-muted">Or made to measure</span>
              <span aria-hidden className="h-px flex-1 bg-line" />
            </>
          )}
        </legend>
        <label className="relative block">
          <input type="radio" name={auto} value={CUSTOM_SIZE} checked={selected} onChange={onSelect} className="peer sr-only" aria-invalid={optionError ? true : undefined} />
          <span
            className={clsx(
              "flex min-h-12 cursor-pointer items-center gap-3 rounded-[2px] border px-4 py-3 transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--focus)]",
              selected ? "border-ink bg-ink text-bg" : optionError ? "border-danger text-ink hover:border-ink" : "border-line-strong text-ink hover:border-ink",
            )}
          >
            <Icon name="ruler" size={18} className={clsx("shrink-0", selected ? "text-gold-soft" : "text-gold-ink")} />
            <span className="min-w-0 flex-1">
              <span className="block text-xs font-semibold tracking-[0.1em] uppercase">Custom size</span>
              <span className={clsx("mt-0.5 block text-xs", selected ? "text-bg/75" : "text-muted")}>Made to your measurements · ready in {leadTime}</span>
            </span>
            <Icon name={selected ? "check" : "chevronDown"} size={16} className="shrink-0" />
          </span>
        </label>
        {optionError && (
          <p id={errorId} role="alert" className="mt-2 text-xs text-danger">
            {optionError}
          </p>
        )}
      </fieldset>

      <AnimatePresence initial={false}>
        {selected && (
          <motion.div
            key="fields"
            initial={reduce ? false : { opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
            transition={{ duration: 0.45, ease: ease.editorial }}
            className="overflow-hidden"
          >
            <div className="mt-4 border border-line bg-surface p-4 sm:p-5">
              <div className="flex items-start gap-3 border-b border-line pb-4">
                <Icon name="info" size={16} className="mt-0.5 shrink-0 text-gold-ink" />
                <div className="space-y-1.5 text-xs leading-relaxed text-ink-2">
                  {options.instructions ? <p className="whitespace-pre-line">{options.instructions}</p> : <p>Measure your body with a soft tape, snug but not tight.</p>}
                  {/* The owner's instructions already explain units; otherwise say it here. */}
                  {(!options.instructions || optionalCount > 0) && (
                    <p>
                      {!options.instructions && (
                        <>
                          Enter every measurement in <strong className="font-semibold text-ink">inches</strong> — decimals such as 16.5 are fine.
                        </>
                      )}
                      {optionalCount > 0 && " Measurements marked optional can be left blank."}
                    </p>
                  )}
                </div>
              </div>

              {startSizes.length > 0 && onBaseSize && (
                <fieldset className="mt-5">
                  <legend className="nav-caps mb-3 flex w-full items-baseline justify-between gap-3 text-ink">
                    <span>Start from size</span>
                    <span className="tracking-normal text-muted normal-case">{baseSize ? `Size ${baseSize} filled in — edit any value` : "Fills in the size chart"}</span>
                  </legend>
                  <div className="flex flex-wrap gap-2">
                    {startSizes.map((s) => (
                      <button
                        key={s}
                        type="button"
                        aria-pressed={baseSize === s}
                        onClick={() => onBaseSize(s)}
                        className={clsx(
                          "grid h-10 min-w-12 place-items-center rounded-[2px] border px-3 text-xs font-semibold tracking-[0.1em] uppercase transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus)]",
                          baseSize === s ? "border-ink bg-ink text-bg" : "border-line-strong text-ink hover:border-ink",
                        )}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </fieldset>
              )}

              {errorCount > 0 && (
                <p role="alert" className="mt-4 flex items-center gap-1.5 text-xs text-danger">
                  <Icon name="info" size={13} /> {errorCount} {errorCount === 1 ? "measurement needs" : "measurements need"} attention.
                </p>
              )}

              {sections.map((section, index) => (
                <fieldset key={section.group || `section-${index}`} className={clsx(index === 0 ? "mt-5" : "mt-7 border-t border-line pt-6")}>
                  <legend className="nav-caps mb-4 flex w-full items-center gap-3 text-ink">
                    {sections.length > 1 && <span className="text-gold-ink">{String(index + 1).padStart(2, "0")}</span>}
                    <span>{section.group || "Your measurements"}</span>
                    <span aria-hidden className="h-px flex-1 bg-line" />
                  </legend>
                  <div className="grid grid-cols-2 gap-x-3 gap-y-4 sm:gap-x-4">
                    {section.fields.map((f) => (
                      <MeasurementInput key={f.key} field={f} id={measurementInputId(idPrefix, f.key)} value={draft[f.key] ?? ""} error={errors[f.key]} onChange={(v) => onChange(f.key, v)} standard={baseSize ? f.base?.[baseSize] : undefined} />
                    ))}
                  </div>
                </fieldset>
              ))}

              <div className="mt-7 border-t border-line pt-6">
                <Field id={notesId} label="Sizing notes" optional hint="Anything the atelier should know — fit preferences, a reference garment." className="min-w-0">
                  <textarea
                    {...fieldAria(notesId, undefined, true)}
                    className="input min-h-24 resize-y py-3"
                    maxLength={MAX_SIZING_NOTES}
                    rows={3}
                    placeholder="e.g. I prefer a relaxed fit through the waist."
                    value={notes}
                    onChange={(e) => onNotesChange(e.target.value)}
                  />
                </Field>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function MeasurementInput({ field, id, value, error, onChange, standard }: { field: MeasurementField; id: string; value: string; error: string | undefined; onChange: (v: string) => void; standard?: number | undefined }) {
  // When started from a standard size, show its chart value so changes are easy to see.
  const changed = standard !== undefined && value.trim() !== "" && Number(value) !== standard;
  const hint = [field.hint, changed ? `Standard: ${standard} in` : ""].filter(Boolean).join(" · ");
  return (
    <Field id={id} label={field.label} error={error} optional={!field.required} {...(hint ? { hint } : {})} className="min-w-0">
      <div className="relative">
        <input
          {...fieldAria(id, error, Boolean(hint))}
          className="input pr-10 tabular-nums"
          type="number"
          inputMode="decimal"
          min="0.01"
          max={MAX_MEASUREMENT}
          step="0.01"
          required={field.required}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        <span aria-hidden className="nav-caps pointer-events-none absolute inset-y-0 right-3 flex items-center text-gold-ink">
          in
        </span>
      </div>
    </Field>
  );
}

/** Collapsible list of the measurements (and notes) saved with a bag line or order item. */
export function MeasurementSummary({
  measurements,
  fields,
  notes,
  className,
}: {
  measurements: CustomMeasurements | undefined;
  /** Labels to show: the order's saved fields, or the product's current ones. */
  fields?: readonly MeasurementField[] | null | undefined;
  notes?: string | undefined;
  className?: string;
}) {
  if (!measurements) return null;
  const sections = measurementRows(measurements, fields);
  return (
    <details className={clsx("group", className)}>
      <summary className="inline-flex min-h-8 cursor-pointer list-none items-center gap-1.5 text-[0.6875rem] font-semibold tracking-[0.12em] text-gold-ink uppercase [&::-webkit-details-marker]:hidden">
        <Icon name="ruler" size={14} /> Your measurements
        <Icon name="chevronDown" size={13} className="transition-transform group-open:rotate-180" />
      </summary>
      <div className="mt-2 space-y-3 border-l border-gold/40 pl-3">
        {sections.map((section, i) => (
          <div key={`${section.group}-${i}`}>
            {sections.length > 1 && section.group && <p className="nav-caps !text-[0.625rem] text-ink">{section.group}</p>}
            <dl className="mt-1 grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-x-4 gap-y-0.5 text-xs">
              {section.rows.map((r) => (
                <div key={r.key} className="flex justify-between gap-2">
                  <dt className="text-muted">{r.label}</dt>
                  <dd className="text-ink tabular-nums">{r.value} in</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
        {notes && (
          <p className="text-xs text-ink-2">
            <span className="text-muted">Notes: </span>
            {notes}
          </p>
        )}
      </div>
    </details>
  );
}
