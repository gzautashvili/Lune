import {
  Component,
  ElementRef,
  booleanAttribute,
  computed,
  effect,
  input,
  model,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import type { FormValueControl } from '@angular/forms/signals';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideSearch } from '@ng-icons/lucide';
import { HlmComboboxImports } from '@spartan-ng/helm/combobox';
import { HlmInput } from '@spartan-ng/helm/input';
import {
  AsYouType,
  getCountryCallingCode,
  parsePhoneNumberFromString,
} from 'libphonenumber-js/min';
import {
  type CountryCode,
  DEFAULT_COUNTRY,
  PHONE_COUNTRIES,
  type PhoneCountry,
  formatNational,
  mainCountry,
  phoneCountry,
  phonePlaceholder,
} from './phone';

@Component({
  selector: 'app-phone-input',
  imports: [NgIcon, HlmComboboxImports, HlmInput],
  providers: [provideIcons({ lucideSearch })],
  host: { class: 'flex w-full' },
  template: `
    <hlm-combobox
      class="shrink-0"
      [value]="country()"
      (valueChange)="selectCountry($event)"
      [itemToString]="countryLabel"
      [disabled]="disabled()"
    >
      <hlm-combobox-trigger
        [class]="'h-10 gap-1.5 rounded-r-none border-r-0 bg-card px-3 font-normal'"
        [forceInvalid]="touched() && invalid()"
      >
        <span class="sr-only">Country code: {{ selected().name }}</span>
        <span class="text-base leading-none" aria-hidden="true">{{ selected().flag }}</span>
        <span class="tabular-nums">{{ selected().dialCode }}</span>
      </hlm-combobox-trigger>

      <hlm-combobox-content *hlmComboboxPortal class="w-72 bg-card">
        <hlm-combobox-input
          placeholder="Search country or code"
          [showTrigger]="false"
          triggerAriaLabel="Countries"
        >
          <ng-icon
            name="lucideSearch"
            class="order-first ml-2.5 text-muted-foreground"
            aria-hidden="true"
          />
        </hlm-combobox-input>
        <hlm-combobox-empty>No country found.</hlm-combobox-empty>
        <div hlmComboboxList>
          @for (item of countries; track item.code) {
            <hlm-combobox-item [value]="item.code">
              <span class="text-base leading-none" aria-hidden="true">{{ item.flag }}</span>
              <span class="min-w-0 flex-1 truncate">{{ item.name }}</span>
              <span class="text-muted-foreground tabular-nums">{{ item.dialCode }}</span>
            </hlm-combobox-item>
          }
        </div>
      </hlm-combobox-content>
    </hlm-combobox>

    <input
      #phoneInput
      hlmInput
      type="tel"
      inputmode="tel"
      autocomplete="tel-national"
      class="min-w-0 flex-1 rounded-l-none bg-card tabular-nums"
      [id]="inputId()"
      [placeholder]="placeholder()"
      [value]="display()"
      [disabled]="disabled()"
      [forceInvalid]="touched() && invalid()"
      [attr.aria-describedby]="describedBy()"
      [attr.aria-invalid]="touched() && invalid() ? true : null"
      (input)="onInput($event)"
      (blur)="touch.emit()"
    />
  `,
})
export class PhoneInput implements FormValueControl<string> {
  readonly value = model('');
  readonly touched = input(false);
  readonly invalid = input(false);
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly touch = output<void>();

  readonly inputId = input.required<string>();
  readonly describedBy = input<string | null>(null);
  readonly defaultCountry = input<CountryCode>(DEFAULT_COUNTRY);

  protected readonly countries = PHONE_COUNTRIES;
  protected readonly countryLabel = (code: CountryCode): string => {
    const country = phoneCountry(code);
    return `${country.name} ${country.dialCode} ${country.code}`;
  };

  protected readonly country = signal<CountryCode>(DEFAULT_COUNTRY);
  protected readonly display = signal('');
  protected readonly selected = computed<PhoneCountry>(() => phoneCountry(this.country()));
  protected readonly placeholder = computed(() => phonePlaceholder(this.country()));

  private readonly phoneInput = viewChild.required<ElementRef<HTMLInputElement>>('phoneInput');
  private emitted: string | null = null;

  constructor() {
    effect(() => {
      const value = this.value();
      const fallback = this.defaultCountry();
      untracked(() => {
        if (value === this.emitted) return;
        const parsed = value ? parsePhoneNumberFromString(value) : undefined;
        if (parsed?.country) {
          this.country.set(parsed.country);
          this.display.set(formatNational(parsed.country, parsed.nationalNumber));
        } else {
          if (!value) this.country.set(fallback);
          this.display.set(value);
        }
        this.emitted = value;
      });
    });
  }

  protected selectCountry(code: CountryCode | null | undefined): void {
    if (!code) return;
    this.country.set(code);
    this.update(digitsOf(this.display().startsWith('+') ? '' : this.display()));
    setTimeout(() => this.phoneInput().nativeElement.focus());
  }

  protected onInput(event: Event): void {
    const field = event.target as HTMLInputElement;
    const raw = field.value;
    const caret = field.selectionStart ?? raw.length;
    let digits = digitsOf(raw);
    let digitsBeforeCaret = digitsOf(raw.slice(0, caret)).length;

    const deleting = (event as InputEvent).inputType?.startsWith('delete');
    if (deleting && digits === digitsOf(this.display()) && digitsBeforeCaret > 0) {
      digits = digits.slice(0, digitsBeforeCaret - 1) + digits.slice(digitsBeforeCaret);
      digitsBeforeCaret--;
    }

    if (raw.trim().startsWith('+')) {
      const typed = new AsYouType();
      typed.input(`+${digits}`);
      const callingCode = typed.getCallingCode();
      if (!callingCode) {
        const partial = `+${digits}`;
        field.value = partial;
        this.display.set(partial);
        this.emitted = digits ? partial : '';
        this.value.set(this.emitted);
        return;
      }
      if (getCountryCallingCode(this.country()) !== callingCode) {
        this.country.set(typed.getCountry() ?? mainCountry(callingCode));
      }
      digits = digits.slice(callingCode.length);
      digitsBeforeCaret = Math.max(0, digitsBeforeCaret - callingCode.length);
    }

    const formatted = this.update(digits);
    field.value = formatted;
    const position = caretAfterDigits(formatted, digitsBeforeCaret);
    field.setSelectionRange(position, position);
  }

  private update(digits: string): string {
    const formatted = digits ? formatNational(this.country(), digits) : '';
    this.display.set(formatted);
    const value = digits ? `+${getCountryCallingCode(this.country())}${digits}` : '';
    this.emitted = value;
    this.value.set(value);
    return formatted;
  }
}

function digitsOf(text: string): string {
  return text.replace(/\D/g, '');
}

function caretAfterDigits(text: string, count: number): number {
  if (count <= 0) return 0;
  let seen = 0;
  for (let i = 0; i < text.length; i++) {
    if (/\d/.test(text[i]) && ++seen === count) return i + 1;
  }
  return text.length;
}
