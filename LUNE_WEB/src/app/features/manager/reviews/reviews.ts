import { DatePipe, DecimalPipe } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { Component, computed, linkedSignal, signal } from '@angular/core';
import type { ReviewPage, ReviewSummaryResponse } from '@core/api/api.types';
import { errorMessage } from '@core/http/problem-details';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideArrowLeft,
  lucideArrowRight,
  lucideCircleAlert,
  lucideMessageSquare,
} from '@ng-icons/lucide';
import { HlmAlertImports } from '@spartan-ng/helm/alert';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmToggleGroupImports } from '@spartan-ng/helm/toggle-group';
import { EmptyState } from '@shared/empty-state/empty-state';
import { PluralPipe } from '@shared/plural';
import { Stars } from '@shared/stars/stars';

const PAGE_SIZE = 20;
const RATINGS = [5, 4, 3, 2, 1];

@Component({
  selector: 'app-manager-reviews',
  imports: [
    DatePipe,
    DecimalPipe,
    NgIcon,
    HlmAlertImports,
    HlmButton,
    HlmToggleGroupImports,
    EmptyState,
    PluralPipe,
    Stars,
  ],
  providers: [
    provideIcons({ lucideArrowLeft, lucideArrowRight, lucideCircleAlert, lucideMessageSquare }),
  ],
  templateUrl: './reviews.html',
})
export default class Reviews {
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

  protected readonly ratingRows = computed(() => {
    const summary = this.summary.value();
    if (!summary) return [];
    return RATINGS.map((stars) => {
      const count = summary.ratingCounts[stars] ?? 0;
      return { stars, count, share: summary.count ? (count / summary.count) * 100 : 0 };
    });
  });

  protected readonly listError = computed(() => errorMessage(this.reviews.error()));

  protected selectRating(value: unknown): void {
    if (typeof value === 'number') this.rating.set(value);
  }
}
