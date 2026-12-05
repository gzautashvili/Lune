import { DatePipe } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import type { ReviewResponse } from '@core/api/api.types';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideStar } from '@ng-icons/lucide';
import { HlmCard } from '@spartan-ng/helm/card';

/** A guest review: rating as stars, the text, the guest's first name and last initial, and the visit date. */
@Component({
  selector: 'app-review-card',
  imports: [DatePipe, NgIcon, HlmCard],
  providers: [provideIcons({ lucideStar })],
  host: { class: 'block' },
  template: `
    <figure hlmCard class="h-full gap-3 p-6">
      <div
        class="flex gap-1"
        role="img"
        [attr.aria-label]="'Rated ' + review().rating + ' out of 5'"
      >
        @for (filled of stars(); track $index) {
          <ng-icon
            name="lucideStar"
            size="16"
            aria-hidden="true"
            [class]="filled ? 'text-brass [&_svg]:fill-current' : 'text-input'"
          />
        }
      </div>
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

  protected readonly stars = computed(() =>
    Array.from({ length: 5 }, (_, i) => i < this.review().rating),
  );

  /** "Ana Tsiklauri" → "Ana T." */
  protected readonly author = computed(() => {
    const [first, ...rest] = this.review().guestName.trim().split(/\s+/);
    const last = rest.at(-1);
    return last ? `${first} ${last[0]}.` : first;
  });
}
