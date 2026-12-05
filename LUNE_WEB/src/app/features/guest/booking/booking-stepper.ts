import { Component, input } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCheck } from '@ng-icons/lucide';

const STEPS = ['Date & time', 'Table', 'Details'];

@Component({
  selector: 'app-booking-stepper',
  imports: [NgIcon],
  providers: [provideIcons({ lucideCheck })],
  host: { class: 'block' },
  template: `
    <p class="eyebrow lg:hidden">Step {{ step() }} of {{ steps.length }}</p>

    <ol class="hidden items-center gap-3 lg:flex" aria-label="Booking steps">
      @for (label of steps; track label; let i = $index; let last = $last) {
        @let number = i + 1;
        <li class="flex items-center gap-3" [attr.aria-current]="number === step() ? 'step' : null">
          <span
            class="flex size-6 items-center justify-center rounded-full border text-xs leading-4 font-medium"
            [class]="
              number <= step()
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-input bg-card text-muted-foreground'
            "
            aria-hidden="true"
          >
            @if (number < step()) {
              <ng-icon name="lucideCheck" size="14" />
            } @else {
              {{ number }}
            }
          </span>
          <span
            class="text-sm leading-5"
            [class]="number === step() ? 'font-medium text-foreground' : 'text-muted-foreground'"
          >
            <span class="sr-only">Step {{ number }}: </span>{{ label }}
            @if (number < step()) {
              <span class="sr-only"> (done)</span>
            }
          </span>
          @if (!last) {
            <span
              class="h-px w-8"
              [class]="number < step() ? 'bg-primary' : 'bg-border'"
              aria-hidden="true"
            ></span>
          }
        </li>
      }
    </ol>
  `,
})
export class BookingStepper {
  readonly step = input.required<number>();
  protected readonly steps = STEPS;
}

@Component({
  selector: 'app-change-eyebrow',
  host: { class: 'eyebrow block' },
  template: `
    <span class="lg:hidden">Change {{ code() }} · Step {{ step() }} of 2</span>
    <span class="hidden lg:inline">Change booking · {{ code() }}</span>
  `,
})
export class ChangeEyebrow {
  readonly code = input.required<string>();
  readonly step = input.required<number>();
}
