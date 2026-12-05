import { Component, computed, input } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideStar } from '@ng-icons/lucide';

@Component({
  selector: 'app-stars',
  imports: [NgIcon],
  providers: [provideIcons({ lucideStar })],
  host: { class: 'flex gap-1' },
  template: `
    @for (filled of stars(); track $index) {
      <ng-icon
        name="lucideStar"
        size="16"
        aria-hidden="true"
        [class]="filled ? 'text-brass [&_svg]:fill-current' : 'text-input'"
      />
    }
  `,
})
export class Stars {
  readonly rating = input.required<number>();

  protected readonly stars = computed(() => {
    const rating = Math.round(this.rating());
    return [1, 2, 3, 4, 5].map((star) => star <= rating);
  });
}
