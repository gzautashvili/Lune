import { type SchemaPath, pattern, required } from '@angular/forms/signals';

export const BOOKING_CODE_PATTERN = /^LN-[A-Z0-9]{4}$/i;

export function normalizeBookingCode(code: string | null | undefined): string {
  return code?.trim().toUpperCase() ?? '';
}

export function validBookingCode(path: SchemaPath<string>): void {
  required(path, { message: 'Enter your booking code.' });
  pattern(path, BOOKING_CODE_PATTERN, { message: 'Booking codes look like LN-G5FW.' });
}
