import {
  type PathKind,
  type SchemaPath,
  type SchemaPathRules,
  validate,
} from '@angular/forms/signals';
import {
  type CountryCode,
  getCountries,
  getCountryCallingCode,
  getExampleNumber,
  AsYouType,
  isValidPhoneNumber,
  parsePhoneNumberFromString,
} from 'libphonenumber-js/min';
import metadata from 'libphonenumber-js/metadata.min.json';
import examples from 'libphonenumber-js/mobile/examples';

export type { CountryCode };

export const DEFAULT_COUNTRY: CountryCode = 'GE';

export interface PhoneCountry {
  code: CountryCode;
  name: string;
  dialCode: string;
  flag: string;
}

const regionNames = new Intl.DisplayNames(['en'], { type: 'region' });

export const PHONE_COUNTRIES: readonly PhoneCountry[] = getCountries()
  .map((code) => ({
    code,
    name: regionNames.of(code) ?? code,
    dialCode: `+${getCountryCallingCode(code)}`,
    flag: flagOf(code),
  }))
  .sort((a, b) =>
    a.code === DEFAULT_COUNTRY ? -1 : b.code === DEFAULT_COUNTRY ? 1 : a.name.localeCompare(b.name),
  );

const BY_CODE = new Map(PHONE_COUNTRIES.map((country) => [country.code, country]));

export function phoneCountry(code: CountryCode): PhoneCountry {
  return BY_CODE.get(code) ?? BY_CODE.get(DEFAULT_COUNTRY)!;
}

export function phonePlaceholder(code: CountryCode): string {
  const example = getExampleNumber(code, examples);
  return example ? formatNational(code, example.nationalNumber) : '';
}

export function formatNational(code: CountryCode, digits: string): string {
  const callingCode = getCountryCallingCode(code);
  const formatted = new AsYouType(code).input(`+${callingCode}${digits}`);
  return formatted.slice(callingCode.length + 1).trim();
}

export function mainCountry(callingCode: string): CountryCode {
  return (
    (metadata.country_calling_codes[callingCode]?.[0] as CountryCode | undefined) ?? DEFAULT_COUNTRY
  );
}

export function isValidPhone(value: string): boolean {
  return isValidPhoneNumber(value);
}

export function formatPhone(phone: string): string {
  return parsePhoneNumberFromString(phone)?.formatInternational() ?? phone;
}

function flagOf(code: string): string {
  return String.fromCodePoint(...[...code].map((char) => 0x1f1e6 + char.charCodeAt(0) - 65));
}

export function validPhone<TPathKind extends PathKind = PathKind.Root>(
  path: SchemaPath<string, SchemaPathRules.Supported, TPathKind>,
  message = 'Enter a full phone number for the chosen country.',
): void {
  validate(path, ({ value }) =>
    value() && !isValidPhone(value()) ? { kind: 'phone', message } : undefined,
  );
}
