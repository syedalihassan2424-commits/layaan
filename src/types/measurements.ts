export interface BodyMeasurements {
  shoulder: string;
  bust: string;
  waist: string;
  hips: string;
  length: string;
  armhole: string;
  biceps: string;
  elbow: string;
  sleevesLength: string;
  wrist: string;
}

export interface TrouserMeasurements {
  naturalWaist: string;
  hip: string;
  thigh: string;
  knee: string;
  frontRise: string;
  backRise: string;
  inseam: string;
  trouserLength: string;
}

export interface CustomerMeasurements {
  dress: string;
  body: BodyMeasurements;
  trouser: TrouserMeasurements;
}

export type MeasurementGroup = "body" | "trouser";
export type MeasurementErrors = Partial<Record<"dress" | `${MeasurementGroup}.${string}`, string>>;

/** One measurement the store owner asks for on a custom-size (made-to-measure) product, in inches. */
export interface MeasurementField {
  /** Stable id the measurement is stored under, e.g. "sleeveLength". */
  key: string;
  label: string;
  /** Section heading on the form ("Upper body"); empty for none. */
  group: string;
  required: boolean;
  /** Short "how to measure" note. */
  hint: string;
  /** Size-chart value per standard size ({"M": 19.5}): the customer can start from a size and edit it. */
  base?: Record<string, number>;
}

/** Custom size settings of a product, configured in the CRM. Offered alongside any standard sizes. */
export interface CustomSizeOptions {
  fields: MeasurementField[];
  /** Owner's measuring / sizing instructions. */
  instructions: string;
}

/** Measurements a customer entered for one bag line, in inches, keyed by field key. */
export type CustomMeasurements = Record<string, number>;
