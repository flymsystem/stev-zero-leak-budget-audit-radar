// The rulebook. Every rule is deterministic: the same claims always produce
// the same flags. "hard" rules cannot be overridden by a reviewer.

export const RULES = {
  DUP_REF: {
    label: 'Duplicate UPI reference',
    severity: 'critical',
    hard: true,
    about: 'Every UPI payment has one 12-digit reference number (UTR). If two claims carry the same reference, one payment is being claimed twice.',
  },
  DUP_SCREENSHOT: {
    label: 'Reused payment screenshot',
    severity: 'critical',
    hard: true,
    about: 'The screenshot is compared pixel-pattern by pixel-pattern with every earlier one, so a cropped or WhatsApp-compressed copy is still caught.',
  },
  SPLIT_DOUBLE: {
    label: 'Same bill claimed twice',
    severity: 'critical',
    hard: false,
    about: 'Same vendor, same amount, same payment date, filed again by another person or group under a different reference.',
  },
  CLAIM_BEFORE_PAYMENT: {
    label: 'Claimed before it was paid',
    severity: 'critical',
    hard: false,
    about: 'The claim was submitted before the date on the payment. Usually means the screenshot timestamp was edited.',
  },
  FUTURE_DATE: {
    label: 'Payment dated in the future',
    severity: 'high',
    hard: false,
    about: 'The payment date is after today.',
  },
  DATE_MISMATCH: {
    label: 'Bill and payment dates differ',
    severity: 'high',
    hard: false,
    about: 'The date on the vendor bill does not match the date of the UPI payment.',
  },
  OUT_OF_WINDOW: {
    label: 'Outside the budget period',
    severity: 'medium',
    hard: false,
    about: 'The payment falls before the fest budget opened or after it closes.',
  },
  REF_FORMAT: {
    label: 'Invalid UPI reference',
    severity: 'high',
    hard: true,
    about: 'A UPI reference is exactly 12 digits. Anything else did not come from a real UPI app.',
  },
  GSTIN_INVALID: {
    label: 'Fake or invalid GSTIN',
    severity: 'high',
    hard: false,
    about: 'The last character of a GSTIN is a checksum of the first 14. Invented numbers fail it.',
  },
  VENDOR_MISMATCH: {
    label: 'GSTIN belongs to another vendor',
    severity: 'high',
    hard: false,
    about: 'The GSTIN on the bill is registered to a different vendor than the one named.',
  },
  VENDOR_UNREGISTERED: {
    label: 'Vendor not on the approved list',
    severity: 'medium',
    hard: false,
    about: 'The vendor has a valid GSTIN but is not on the treasury’s approved vendor list.',
  },
  THRESHOLD_SPLIT: {
    label: 'Split to avoid sign-off',
    severity: 'medium',
    hard: false,
    about: 'Two payments to the same vendor by the same person within 2 days, each under the sign-off limit but over it together.',
  },
  BUDGET_BREACH: {
    label: 'Category budget exceeded',
    severity: 'high',
    hard: true,
    about: 'Approving the claim would take its category past the limit. The category is locked; nothing goes over.',
  },
  BAD_INPUT: {
    label: 'Missing or invalid details',
    severity: 'high',
    hard: true,
    about: 'A required field is missing or malformed.',
  },
};

export const SEVERITY_WEIGHT = { critical: 60, high: 35, medium: 15 };

export const RULE_ORDER = Object.keys(RULES);
