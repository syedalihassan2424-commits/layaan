import { AnimatePresence, motion } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { useCatalogVersion } from "@/data/catalogStore";
import { customLeadTime, maxQuantityFor, offerFor, stockFor } from "@/data/commerce";
import type { SizeId } from "@/types/commerce";
import type { Product } from "@/types/product";
import { useMeasurementDraft } from "@/hooks/useMeasurementDraft";
import { CUSTOM_SIZE, draftFromSize, toCustomMeasurements, validateCustomMeasurements } from "@/utils/measurements";
import { GoldBurst } from "../fx/GoldBurst";
import { WishlistButton } from "../product/ProductCard";
import { Button } from "../ui/Button";
import { Icon } from "../ui/Icon";
import { Price, QuantityStepper, SizeSelector } from "./controls";
import { CustomSizeSelector, measurementInputId } from "./CustomSize";
import { SizeGuideButton } from "./SizeGuide";
import { useAddToBag } from "./useAddToBag";

/** Price, size, quantity, add to bag and wishlist — shared by the product page and quick view. */
export function PurchasePanel({ product, onAdded }: { product: Product; onAdded?: () => void }) {
  useCatalogVersion();
  const offer = offerFor(product.id);
  const addToBag = useAddToBag();
  const [size, setSize] = useState<SizeId | null>(null);
  // Custom size (made to measure) is offered alongside the standard sizes when the owner enables it.
  const customSize = product.customSize;
  // Entries are kept per product for this visit, so they survive quick view, navigation and reloads.
  const [{ custom: customChosen, draft, notes, baseSize }, updateDraft] = useMeasurementDraft(product.id);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState(false);
  const idPrefix = `custom-size-${useId().replace(/[^\w-]/g, "")}`;
  const panelRef = useRef<HTMLDivElement>(null);
  const [qty, setQty] = useState(1);
  const [error, setError] = useState<string>();
  const [added, setAdded] = useState(false);
  const [burst, setBurst] = useState(0);
  const timer = useRef<number>(undefined);

  useEffect(() => {
    setSize(null);
    setQty(1);
    setError(undefined);
    setFieldErrors({});
    setChecked(false);
  }, [product.id]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  if (!offer) return <p className="text-sm text-muted">This look isn't available to order yet.</p>;

  const hasSizes = offer.sizes.length > 0;
  const custom = Boolean(customSize) && customChosen;

  const sizeAvailable = (s: string) => {
    const stock = stockFor(product.id, s);
    return stock === null || stock > 0;
  };
  // Standard sizes: the selected size's stock caps the quantity; a custom size never uses size stock.
  const maxQty = custom ? maxQuantityFor(product.id, CUSTOM_SIZE) : size ? maxQuantityFor(product.id, size) : undefined;
  const selectedStock = size ? stockFor(product.id, size) : null;
  const soldOut = !offer.available;

  const setMeasurement = (key: string, value: string) => {
    const next = { ...draft, [key]: value };
    updateDraft((prev) => ({ ...prev, draft: next }));
    // After the first add attempt, re-validate as the customer corrects fields.
    if (checked && customSize) setFieldErrors(validateCustomMeasurements(customSize.fields, next));
  };

  const chooseSize = (s: SizeId) => {
    setSize(s);
    setError(undefined);
    if (customChosen) updateDraft((prev) => ({ ...prev, custom: false }));
  };
  /** Fills the form with a standard size's size-chart values, for the customer to edit. */
  const startFrom = (s: string) => {
    if (!customSize) return;
    const next = draftFromSize(customSize.fields, s, draft);
    updateDraft((prev) => ({ ...prev, draft: next, baseSize: s }));
    if (checked) setFieldErrors(validateCustomMeasurements(customSize.fields, next));
  };
  const chooseCustom = () => {
    setError(undefined);
    updateDraft((prev) => ({ ...prev, custom: true }));
    // Coming from a standard size: start the custom form from that size's chart, if the form is still empty.
    if (size && customSize && Object.values(draft).every((v) => !v.trim()) && customSize.fields.some((f) => f.base?.[size] !== undefined)) startFrom(size);
    setSize(null);
  };

  const confirmAdded = () => {
    setAdded(true);
    setBurst((b) => b + 1);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setAdded(false), 1800);
    onAdded?.();
  };

  const submit = () => {
    if (custom && customSize) {
      setChecked(true);
      const found = validateCustomMeasurements(customSize.fields, draft);
      setFieldErrors(found);
      const first = Object.keys(found)[0];
      if (first) {
        panelRef.current?.querySelector<HTMLElement>(`[id="${measurementInputId(idPrefix, first)}"]`)?.focus();
        return;
      }
      // The atelier sees which standard size the customer started from.
      const fullNotes = [baseSize ? `Based on size ${baseSize}` : "", notes.trim()].filter(Boolean).join(" — ");
      addToBag(product, CUSTOM_SIZE, qty, toCustomMeasurements(customSize.fields, draft), fullNotes);
      confirmAdded();
      return;
    }
    if (!size) {
      setError(!hasSizes ? "Please choose Custom size and enter your measurements." : customSize ? "Please select a size, or choose Custom size." : "Please select a size.");
      return;
    }
    if (!sizeAvailable(size)) {
      setError("This size is sold out. Please choose another size.");
      return;
    }
    addToBag(product, size, Math.min(qty, maxQuantityFor(product.id, size)));
    confirmAdded();
  };

  return (
    <div ref={panelRef} className="flex flex-col gap-6">
      <p className="text-xl font-semibold tracking-[0.04em]">
        <Price amount={offer.price} />
        {offer.compareAt && (
          <span className="ml-3 text-base font-normal text-muted line-through">
            <span className="sr-only">Was </span>
            <Price amount={offer.compareAt} />
          </span>
        )}
      </p>
      {soldOut && (
        <p role="status" className="-mt-3 text-sm font-semibold text-danger">
          Sold out — this look is currently unavailable.
        </p>
      )}
      {hasSizes && (
        <SizeSelector
          sizes={offer.sizes}
          value={size}
          onChange={chooseSize}
          error={error}
          legendAction={<SizeGuideButton chart={product.sizeChart} />}
          isAvailable={sizeAvailable}
        />
      )}
      {size && selectedStock !== null && selectedStock > 0 && selectedStock <= 3 && (
        <p role="status" className="-mt-3 text-xs font-semibold text-gold-ink">
          Only {selectedStock} left in size {size}
        </p>
      )}

      {customSize && !soldOut && (
        <CustomSizeSelector
          options={customSize}
          idPrefix={idPrefix}
          selected={custom}
          onSelect={chooseCustom}
          draft={draft}
          onChange={setMeasurement}
          notes={notes}
          onNotesChange={(v) => updateDraft((prev) => ({ ...prev, notes: v }))}
          errors={fieldErrors}
          optionError={hasSizes ? undefined : error}
          standalone={!hasSizes}
          leadTime={customLeadTime()}
          sizes={offer.sizes}
          baseSize={baseSize}
          onBaseSize={startFrom}
        />
      )}

      <div className="flex flex-col items-stretch gap-3 xs:flex-row">
        <QuantityStepper value={qty} onChange={(n) => setQty(Math.max(1, maxQty ? Math.min(n, maxQty) : n))} {...(maxQty ? { max: Math.max(1, maxQty) } : {})} />
        <div className="relative flex min-w-0 flex-1">
        <Button onClick={submit} className="w-full" aria-live="polite" disabled={soldOut}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.span key={String(added)} className="flex items-center gap-2" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }}>
              {added ? (
                <>
                  <Icon name="check" size={16} /> Added to bag
                </>
              ) : (
                <>
                  <Icon name="bag" size={16} /> Add to bag
                </>
              )}
            </motion.span>
          </AnimatePresence>
        </Button>
        {burst > 0 && <GoldBurst key={burst} />}
        </div>
      </div>
      <WishlistButton product={product} variant="inline" className="self-start" />
    </div>
  );
}
