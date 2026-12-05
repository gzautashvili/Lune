import { Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { BookingResponse } from '@core/api/api.types';
import { RestaurantService } from '@core/restaurant/restaurant.service';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCalendar, lucideStar } from '@ng-icons/lucide';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmCard } from '@spartan-ng/helm/card';

@Component({
  selector: 'app-booking-status-note',
  imports: [RouterLink, NgIcon, HlmButton, HlmCard],
  providers: [provideIcons({ lucideCalendar, lucideStar })],
  host: { class: 'contents' },
  template: `
    @switch (booking().status) {
      @case ('Seated') {
        <section hlmCard class="gap-2 p-5">
          <h2 class="font-sans text-sm leading-5 font-medium">You’re at the table</h2>
          <p class="text-xs leading-4 text-muted-foreground">Enjoy your meal.</p>
        </section>
      }
      @case ('Completed') {
        <section hlmCard class="items-start gap-2 p-5">
          <h2 class="font-sans text-sm leading-5 font-medium">Thanks for visiting!</h2>
          <p class="text-xs leading-4 text-muted-foreground">
            @if (restaurant.settings.value()?.reviewWindowDays; as days) {
              Review your visit within {{ days }} days.
            } @else {
              Tell other guests how it was.
            }
          </p>
          <a hlmBtn size="sm" routerLink="/reviews" [queryParams]="{ code: booking().code }">
            <ng-icon name="lucideStar" aria-hidden="true" />
            Review your visit
          </a>
        </section>
      }
      @case ('Cancelled') {
        <section hlmCard class="items-start gap-2 p-5">
          <h2 class="font-sans text-sm leading-5 font-medium">Booking cancelled</h2>
          <p class="text-xs leading-4 text-muted-foreground">The table is free again.</p>
          <a hlmBtn size="sm" variant="outline" routerLink="/book">
            <ng-icon name="lucideCalendar" aria-hidden="true" />
            Book again
          </a>
        </section>
      }
      @case ('NoShow') {
        <section hlmCard class="gap-2 p-5">
          <h2 class="font-sans text-sm leading-5 font-medium">Marked as no-show</h2>
          <p class="text-xs leading-4 text-muted-foreground">We waited, but you did not arrive.</p>
        </section>
      }
    }
  `,
})
export class BookingStatusNote {
  protected readonly restaurant = inject(RestaurantService);

  readonly booking = input.required<BookingResponse>();
}
