import { DatePipe } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import type { ReviewResponse } from '@core/api/api.types';
import { HlmCard } from '@spartan-ng/helm/card';
import { Stars } from '@shared/stars/stars';

@Component({
  selector: 'app-review-card',
  imports: [DatePipe, HlmCard, Stars],
  host: { class: 'block' },
  template: `
    <figure hlmCard class="h-full gap-3 p-6">
      <app-stars
        role="img"
        [rating]="review().rating"
        [attr.aria-label]="'Rated ' + review().rating + ' out of 5'"
      />
      <blockquote class="text-base leading-6 text-foreground">{{ review().text }}</blockquote>
      <figcaption class="flex items-center gap-2 text-sm leading-5">
        <span class="font-medium">{{ author() }}</span>
        <span class="text-muted-foreground">
          ·
          <time [attr.datetime]="review().visitedAt">{{
            review().visitedAt | date: 'd MMM y' : 'UTC'
          }}</time>
        </span>
      </figcaption>
    </figure>
  `,
})
export class ReviewCard {
  readonly review = input.required<ReviewResponse>();

  protected readonly author = computed(() => {
    const [first, ...rest] = this.review().guestName.trim().split(/\s+/);
    const last = rest.at(-1);
    return last ? `${first} ${last[0]}.` : first;
  });
}
