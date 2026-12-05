import { DecimalPipe, NgOptimizedImage } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { ProductResponse, ReviewPage, ReviewSummaryResponse } from '@core/api/api.types';
import { RestaurantService } from '@core/restaurant/restaurant.service';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideArrowRight,
  lucideCalendar,
  lucideClock,
  lucideStar,
  lucideTicket,
  lucideUsers,
} from '@ng-icons/lucide';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmCard } from '@spartan-ng/helm/card';
import { DishCard } from '@shared/dish-card/dish-card';
import { ReviewCard } from '@shared/review-card/review-card';

interface Fact {
  icon: string;
  /** Desktop wording, and the shorter phone wording from the Figma phone frame. */
  title: string;
  shortTitle: string;
  detail: string;
  shortDetail: string;
}

@Component({
  selector: 'app-home',
  imports: [
    RouterLink,
    DecimalPipe,
    NgOptimizedImage,
    NgIcon,
    HlmButton,
    HlmCard,
    DishCard,
    ReviewCard,
  ],
  providers: [
    provideIcons({
      lucideArrowRight,
      lucideCalendar,
      lucideClock,
      lucideStar,
      lucideTicket,
      lucideUsers,
    }),
  ],
  templateUrl: './home.html',
})
export default class Home {
  private readonly restaurant = inject(RestaurantService);

  protected readonly products = httpResource<ProductResponse[]>(() => '/api/products');
  protected readonly summary = httpResource<ReviewSummaryResponse>(() => '/api/reviews/summary');
  protected readonly latestReviews = httpResource<ReviewPage>(() => ({
    url: '/api/reviews',
    params: { pageSize: 3 },
  }));

  /** One available dish from each of the first four categories (the API orders by category). */
  protected readonly featuredDishes = computed(() => {
    const featured = new Map<string, ProductResponse>();
    for (const dish of this.products.value() ?? []) {
      if (dish.isAvailable && !featured.has(dish.categoryId)) featured.set(dish.categoryId, dish);
    }
    return [...featured.values()].slice(0, 4);
  });

  /** The booking policy from the restaurant's settings, in the guest's words. */
  protected readonly facts = computed<Fact[] | null>(() => {
    const settings = this.restaurant.settings.value();
    const hours = this.restaurant.openingHours();
    if (!settings || !hours) return null;

    const ahead = duration(settings.minMinutesAhead);
    const days = `${settings.maxDaysAhead} ${settings.maxDaysAhead === 1 ? 'day' : 'days'} ahead`;
    const guests = `1 – ${settings.maxGuests} guests`;
    const deadline = `${settings.changeDeadlineHours} h before`;
    return [
      {
        icon: 'lucideClock',
        title: 'Open every day',
        shortTitle: 'Every day',
        detail: hours,
        shortDetail: hours,
      },
      {
        icon: 'lucideUsers',
        title: guests,
        shortTitle: guests,
        detail: 'Larger group? Call us',
        shortDetail: 'Bigger? Call us',
      },
      {
        icon: 'lucideCalendar',
        title: `Up to ${days}`,
        shortTitle: days,
        detail: `At least ${ahead} before`,
        shortDetail: `${ahead} before`,
      },
      {
        icon: 'lucideTicket',
        title: 'Change or cancel',
        shortTitle: 'Change / cancel',
        detail: `With your code, ${deadline}`,
        shortDetail: `Up to ${deadline}`,
      },
    ];
  });
}

/** 60 → "1 hour", 120 → "2 hours", 90 → "90 minutes". */
function duration(minutes: number): string {
  if (minutes % 60 !== 0) return `${minutes} minutes`;
  const hours = minutes / 60;
  return `${hours} ${hours === 1 ? 'hour' : 'hours'}`;
}
