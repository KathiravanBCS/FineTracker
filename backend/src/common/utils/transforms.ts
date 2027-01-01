/** class-transformer helpers shared by the input DTOs of the purchasing modules. */

/** Trims a string; any other value is left for the validators to judge. */
export const trim = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

/** An empty or blank string means "not set": it becomes null. */
export const trimToNull = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() || null : value;

/** Like trimToNull, and upper-cases what is left (tax numbers, vendor references). */
export const trimUpperToNull = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim().toUpperCase() || null : value;
