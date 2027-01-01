import { registerDecorator, type ValidationOptions } from 'class-validator';
import { isDateOnly } from '../utils/date-only';

/** A calendar date written as YYYY-MM-DD (for example 2027-01-31). */
export function IsDateOnly(options?: ValidationOptions): PropertyDecorator {
  return (target: object, propertyName: string | symbol) => {
    registerDecorator({
      name: 'isDateOnly',
      target: target.constructor,
      propertyName: propertyName as string,
      options: {
        message: `${String(propertyName)} must be a date written as YYYY-MM-DD`,
        ...options,
      },
      validator: { validate: (value: unknown) => isDateOnly(value) },
    });
  };
}
