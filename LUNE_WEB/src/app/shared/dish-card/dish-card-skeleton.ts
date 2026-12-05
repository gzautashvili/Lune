import { Component } from '@angular/core';
import { HlmCard } from '@spartan-ng/helm/card';
import { HlmSkeleton } from '@spartan-ng/helm/skeleton';

@Component({
  selector: 'app-dish-card-skeleton',
  imports: [HlmCard, HlmSkeleton],
  host: { class: 'block', 'aria-hidden': 'true' },
  template: `
    <div hlmCard size="sm" class="h-full gap-0 overflow-hidden pt-0">
      <hlm-skeleton class="h-45 rounded-none" />
      <div class="flex flex-col gap-2 p-4">
        <div class="flex items-center justify-between gap-3">
          <hlm-skeleton class="h-5 w-35" />
          <hlm-skeleton class="h-5 w-10" />
        </div>
        <hlm-skeleton class="mt-1 h-3 w-full" />
        <hlm-skeleton class="h-3 w-2/3" />
        <div class="flex gap-1 pt-2">
          <hlm-skeleton class="h-5 w-14 rounded-full" />
          <hlm-skeleton class="h-5 w-16 rounded-full" />
        </div>
      </div>
    </div>
  `,
})
export class DishCardSkeleton {}
