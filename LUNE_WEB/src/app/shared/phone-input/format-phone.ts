import { parsePhoneNumberFromString } from 'libphonenumber-js/min';

export function formatPhone(phone: string): string {
  return parsePhoneNumberFromString(phone)?.formatInternational() ?? phone;
}
