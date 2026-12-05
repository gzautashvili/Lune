import { Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideArrowLeft } from '@ng-icons/lucide';
import { HlmButton } from '@spartan-ng/helm/button';
import { BookingDraft } from './booking-draft';
import { BookingStepper } from './booking-stepper';
import { ChangeEyebrow } from './change-eyebrow';

@Component({
  selector: 'app-booking-header',
  imports: [RouterLink, NgIcon, HlmButton, BookingStepper, ChangeEyebrow],
  providers: [provideIcons({ lucideArrowLeft })],
  host: { class: 'flex flex-col gap-1 lg:gap-8' },
  template: `
    @if (draft.original(); as original) {
      @if (step() === 1) {
        <a
          hlmBtn
          variant="link"
          class="hidden self-start lg:inline-flex"
          routerLink="/my-booking"
          [queryParams]="{ code: original.code }"
        >
          <ng-icon name="lucideArrowLeft" aria-hidden="true" />
          My booking
        </a>
      } @else {
        <a
          hlmBtn
          variant="link"
          class="hidden self-start lg:inline-flex"
          [routerLink]="draft.basePath()"
        >
          <ng-icon name="lucideArrowLeft" aria-hidden="true" />
          Date &amp; time
        </a>
      }
    } @else {
      <app-booking-stepper [step]="step()" />
    }
    <div class="flex flex-col gap-1 lg:gap-2">
      @if (draft.original(); as original) {
        <app-change-eyebrow [code]="original.code" [step]="step()" />
      }
      <h1 class="text-3xl leading-9 lg:text-[2.5rem] lg:leading-12 lg:tracking-[-0.5px]">
        {{ heading() }}
      </h1>
      <ng-content />
    </div>
  `,
})
export class BookingHeader {
  protected readonly draft = inject(BookingDraft);

  readonly step = input.required<number>();
  readonly heading = input.required<string>();
}
