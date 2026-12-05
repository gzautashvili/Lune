import { DecimalPipe } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import type { ReviewPage, ReviewSummaryResponse } from '@core/api/api.types';
import { problemMessage, toProblemDetails } from '@core/http/problem-details';
import { injectMediaQuery } from '@core/layout/media-query';
import { RestaurantService } from '@core/restaurant/restaurant.service';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideArrowLeft,
  lucideArrowRight,
  lucideCircleAlert,
  lucideMessageSquare,
  lucideStar,
} from '@ng-icons/lucide';
import { HlmAlertImports } from '@spartan-ng/helm/alert';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmCard } from '@spartan-ng/helm/card';
import { HlmSheetImports } from '@spartan-ng/helm/sheet';
import { HlmToggleGroupImports } from '@spartan-ng/helm/toggle-group';
import { ReviewCard } from '@shared/review-card/review-card';
import { ReviewForm } from './review-form';

const PAGE_SIZE = 6;
const RATINGS = [5, 4, 3, 2, 1];

@Component({
  selector: 'app-reviews',
  imports: [
    DecimalPipe,
    NgIcon,
    HlmAlertImports,
    HlmButton,
    HlmCard,
    HlmSheetImports,
    HlmToggleGroupImports,
    ReviewCard,
    ReviewForm,
  ],
  providers: [
    provideIcons({
      lucideArrowLeft,
      lucideArrowRight,
      lucideCircleAlert,
      lucideMessageSquare,
      lucideStar,
    }),
  ],
  templateUrl: './reviews.html',
})
export default class Reviews {
  readonly code = input<string>();

  private readonly restaurant = inject(RestaurantService);
  protected readonly isWide = injectMediaQuery('(min-width: 64rem)');
  protected readonly reviewRules = computed(() => {
    const days = this.restaurant.settings.value()?.reviewWindowDays;
    const window = days ? `, up to ${days} days after it` : '';
    return `One review per visit${window}. Reviews are public and can’t be edited.`;
  });

  protected readonly filters = [
    { value: 0, label: 'All' },
    ...RATINGS.map((rating) => ({
      value: rating,
      label: `${rating} ${rating === 1 ? 'star' : 'stars'}`,
    })),
  ];

  protected readonly summary = httpResource<ReviewSummaryResponse>(() => '/api/reviews/summary');

  protected readonly rating = signal(0);
  protected readonly page = linkedSignal({ source: this.rating, computation: () => 1 });

  protected readonly reviews = httpResource<ReviewPage>(() => {
    const rating = this.rating();
    return {
      url: '/api/reviews',
      params: { page: this.page(), pageSize: PAGE_SIZE, ...(rating && { rating }) },
    };
  });

  protected readonly pageCount = computed(() => {
    const total = this.reviews.value()?.totalCount ?? 0;
    return Math.max(1, Math.ceil(total / PAGE_SIZE));
  });

  protected readonly averageStars = computed(() => {
    const average = this.summary.value()?.averageRating ?? 0;
    return [1, 2, 3, 4, 5].map((star) => star <= Math.round(average));
  });

  protected readonly ratingRows = computed(() => {
    const summary = this.summary.value();
    if (!summary) return [];
    return RATINGS.map((stars) => {
      const count = summary.ratingCounts[stars] ?? 0;
      return { stars, count, share: summary.count ? (count / summary.count) * 100 : 0 };
    });
  });

  protected readonly listError = computed(() => {
    const error = this.reviews.error();
    return error ? problemMessage(toProblemDetails(error)) : null;
  });

  protected readonly formOpen = linkedSignal(() => Boolean(this.code()));
  protected readonly sheetState = computed(() =>
    this.formOpen() && !this.isWide() ? 'open' : 'closed',
  );

  protected selectRating(value: unknown): void {
    if (typeof value === 'number') this.rating.set(value);
  }

  protected goTo(page: number): void {
    if (page >= 1 && page <= this.pageCount()) this.page.set(page);
  }

  protected onPublished(): void {
    this.summary.reload();
    this.reviews.reload();
  }
}
