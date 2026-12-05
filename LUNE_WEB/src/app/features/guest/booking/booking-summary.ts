import { DatePipe } from '@angular/common';
import { Component, computed, inject, input } from '@angular/core';
import { RestaurantService, formatDuration } from '@core/restaurant/restaurant.service';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideArmchair, lucideCalendar, lucideClock, lucideUsers } from '@ng-icons/lucide';
import { HlmCard } from '@spartan-ng/helm/card';
import { HlmSeparator } from '@spartan-ng/helm/separator';
import { BookingDraft } from './booking-draft';

@Component({
  selector: 'app-booking-summary',
  imports: [DatePipe, NgIcon, HlmCard, HlmSeparator],
  providers: [provideIcons({ lucideCalendar, lucideClock, lucideUsers, lucideArmchair })],
  host: { class: 'block' },
  template: `
    <section hlmCard aria-labelledby="summary-title" class="gap-4 p-6">
      <h2 id="summary-title" class="text-xl leading-7 font-medium">Your booking</h2>

      <dl class="flex flex-col gap-4 text-sm leading-5">
        <div class="flex items-center gap-3">
          <ng-icon name="lucideCalendar" size="16" aria-hidden="true" />
          <dt class="flex-1 text-muted-foreground">Date</dt>
          <dd class="font-medium">{{ draft.day() | date: 'EEE, d MMM' : 'UTC' }}</dd>
        </div>
        <div class="flex items-center gap-3">
          <ng-icon name="lucideClock" size="16" aria-hidden="true" />
          <dt class="flex-1 text-muted-foreground">Time</dt>
          @if (draft.startsAt(); as startsAt) {
            <dd class="font-medium">
              {{ startsAt | date: 'HH:mm' : 'UTC' }} – {{ draft.endsAt() | date: 'HH:mm' : 'UTC' }}
            </dd>
          } @else {
            <dd class="font-medium text-muted-foreground">Not chosen</dd>
          }
        </div>
        <div class="flex items-center gap-3">
          <ng-icon name="lucideUsers" size="16" aria-hidden="true" />
          <dt class="flex-1 text-muted-foreground">Guests</dt>
          <dd class="font-medium">{{ draft.guests() }}</dd>
        </div>
        <div class="flex items-center gap-3">
          <ng-icon name="lucideArmchair" size="16" aria-hidden="true" />
          <dt class="flex-1 text-muted-foreground">Table</dt>
          @if (draft.table(); as table) {
            <dd class="font-medium">Table {{ table.number }} · {{ table.seats }} seats</dd>
          } @else {
            <dd class="font-medium text-muted-foreground">Not chosen</dd>
          }
        </div>
      </dl>

      <hlm-separator />

      @if (policy(); as policy) {
        <p class="text-xs leading-4 text-muted-foreground">{{ policy }}</p>
      }

      <div class="flex flex-col gap-4">
        <ng-content />
      </div>
    </section>
  `,
})
export class BookingSummary {
  protected readonly draft = inject(BookingDraft);
  private readonly restaurant = inject(RestaurantService);

  protected readonly policy = computed(() => {
    const settings = this.restaurant.settings.value();
    if (!settings) return null;
    return (
      `The table is yours for ${formatDuration(settings.bookingDurationMinutes)}. ` +
      `Change or cancel with your booking code up to ${settings.changeDeadlineHours} hours before.`
    );
  });
}

@Component({
  selector: 'app-booking-bar',
  host: {
    class:
      'sticky bottom-0 z-20 -mx-4 flex flex-col gap-3 border-t bg-card px-4 pt-3 pb-4 md:-mx-8 md:px-8 lg:hidden',
  },
  template: `
    <p class="text-xs leading-4 text-muted-foreground">{{ text() }}</p>
    <ng-content />
  `,
})
export class BookingBar {
  readonly text = input('');
}
