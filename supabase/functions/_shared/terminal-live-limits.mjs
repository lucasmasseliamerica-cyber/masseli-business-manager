// Owner-approved commercial ceiling: USD 500. A missing deployment setting retains the USD 2 pilot.
export const TERMINAL_MIN_AMOUNT_MINOR = 50;
export const TERMINAL_PILOT_LIMIT_MINOR = 200;
export const TERMINAL_COMMERCIAL_CEILING_MINOR = 50000;
export function validTerminalLimit(value) {
  return Number.isSafeInteger(value) && value >= TERMINAL_MIN_AMOUNT_MINOR && value <= TERMINAL_COMMERCIAL_CEILING_MINOR;
}
export function configuredTerminalLimit(value) {
  if (value == null) return TERMINAL_PILOT_LIMIT_MINOR;
  if (typeof value !== 'string' || !/^[0-9]{1,8}$/.test(value)) return null;
  const amount = Number(value);
  return validTerminalLimit(amount) ? amount : null;
}
