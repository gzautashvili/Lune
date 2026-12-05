import { CurrencyPipe, NgOptimizedImage } from '@angular/common';
import { Component, booleanAttribute, computed, input, output, linkedSignal } from '@angular/core';
import type { ProductResponse } from '@core/api/api.types';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideUtensils } from '@ng-icons/lucide';
import { HlmBadge } from '@spartan-ng/helm/badge';
import { HlmCard } from '@spartan-ng/helm/card';

@Component({
  selector: 'app-dish-card',
  imports: [NgOptimizedImage, CurrencyPipe, NgIcon, HlmCard, HlmBadge],
  providers: [provideIcons({ lucideUtensils })],
  host: { class: 'block' },
  template: `
    <article
      hlmCard
      size="sm"
      class="relative h-full gap-0 pt-0 transition-shadow hover:shadow-md has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
    >
      <div class="relative flex h-45 items-center justify-center bg-muted">
        <ng-icon name="lucideUtensils" size="24" class="text-brass" aria-hidden="true" />
        @if (dish().imageUrl && !imageFailed()) {
          <img
            [ngSrc]="dish().imageUrl"
            alt=""
            fill
            [priority]="priority()"
            ngSrcset="250w, 330w, 500w, 960w"
            sizes="(min-width: 1280px) 27vw, (min-width: 640px) 50vw, 100vw"
            class="object-cover transition-opacity duration-300 motion-reduce:transition-none"
            [class.opacity-0]="!imageLoaded()"
            [class.grayscale]="!dish().isAvailable"
            (load)="imageLoaded.set(true)"
            (error)="imageFailed.set(true)"
          />
        }
      </div>

      <div class="flex flex-1 flex-col gap-2 p-4">
        <div
          class="flex items-start justify-between gap-3"
          [class.text-muted-foreground]="!dish().isAvailable"
        >
          <h3 class="min-w-0 flex-1 text-xl leading-7 font-medium">
            <button
              type="button"
              class="block w-full cursor-pointer truncate text-left outline-none after:absolute after:inset-0 after:rounded-xl"
              [attr.aria-label]="dish().name + ', see details'"
              (click)="opened.emit()"
            >
              {{ dish().name }}
            </button>
          </h3>
          <p
            class="shrink-0 text-base leading-6 font-medium"
            [class.text-primary]="dish().isAvailable"
          >
            {{ dish().price | currency: 'USD' : 'symbol' : '1.0-2' }}
          </p>
        </div>

        <p class="line-clamp-2 text-sm leading-5 text-muted-foreground">
          {{ dish().description }}
        </p>

        @if (hasTags()) {
          <ul class="flex gap-1 overflow-hidden pt-1" aria-label="Diet and allergens">
            @if (!dish().isAvailable) {
              <li hlmBadge variant="destructive" class="shrink-0">Sold out</li>
            }
            @if (dish().isVegetarian) {
              <li hlmBadge variant="secondary" class="shrink-0">Vegetarian</li>
            }
            @if (dish().isVegan) {
              <li hlmBadge variant="secondary" class="shrink-0">Vegan</li>
            }
            @for (allergen of dish().allergens; track allergen.id) {
              <li hlmBadge variant="outline" class="shrink-0">{{ allergen.name }}</li>
            }
          </ul>
        }
      </div>
    </article>
  `,
})
export class DishCard {
  readonly dish = input.required<ProductResponse>();
  readonly priority = input(false, { transform: booleanAttribute });
  readonly opened = output<void>();

  protected readonly imageFailed = linkedSignal({
    source: () => this.dish().imageUrl,
    computation: () => false,
  });
  protected readonly imageLoaded = linkedSignal({
    source: () => this.dish().imageUrl,
    computation: () => false,
  });

  protected readonly hasTags = computed(() => {
    const dish = this.dish();
    return !dish.isAvailable || dish.isVegetarian || dish.isVegan || dish.allergens.length > 0;
  });
}
