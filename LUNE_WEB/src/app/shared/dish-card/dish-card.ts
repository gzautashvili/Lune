import { CurrencyPipe, NgOptimizedImage } from '@angular/common';
import { Component, booleanAttribute, computed, input, signal } from '@angular/core';
import type { ProductResponse } from '@core/api/api.types';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideUtensils } from '@ng-icons/lucide';
import { HlmBadge } from '@spartan-ng/helm/badge';
import { HlmCard } from '@spartan-ng/helm/card';

/** A dish from the menu: photo, name, price, description, diet badges and allergens. */
@Component({
  selector: 'app-dish-card',
  imports: [NgOptimizedImage, CurrencyPipe, NgIcon, HlmCard, HlmBadge],
  providers: [provideIcons({ lucideUtensils })],
  host: { class: 'block' },
  template: `
    <article hlmCard size="sm" class="h-full gap-0 pt-0">
      <div class="relative flex h-45 items-center justify-center bg-muted">
        <ng-icon name="lucideUtensils" size="24" class="text-brass" aria-hidden="true" />
        @if (dish().imageUrl && !imageFailed()) {
          <img
            [ngSrc]="dish().imageUrl"
            alt=""
            fill
            [priority]="priority()"
            sizes="(min-width: 1280px) 25vw, (min-width: 640px) 50vw, 100vw"
            class="object-cover"
            [class.grayscale]="!dish().isAvailable"
            (error)="imageFailed.set(true)"
          />
        }
      </div>

      <div class="flex flex-1 flex-col gap-2 p-4">
        <div
          class="flex items-start justify-between gap-3"
          [class.text-muted-foreground]="!dish().isAvailable"
        >
          <h3 class="text-xl leading-7 font-medium">{{ dish().name }}</h3>
          <p class="text-base leading-6 font-medium" [class.text-primary]="dish().isAvailable">
            {{ dish().price | currency: 'USD' : 'symbol' : '1.0-2' }}
          </p>
        </div>

        <p class="text-sm leading-5 text-muted-foreground" [class.line-clamp-2]="compact()">
          {{ dish().description }}
        </p>

        @if (hasTags()) {
          <ul class="flex flex-wrap gap-1 pt-1" aria-label="Diet and allergens">
            @if (!dish().isAvailable) {
              <li hlmBadge variant="destructive">Sold out</li>
            }
            @if (dish().isVegetarian) {
              <li hlmBadge variant="secondary">Vegetarian</li>
            }
            @if (dish().isVegan) {
              <li hlmBadge variant="secondary">Vegan</li>
            }
            @for (allergen of dish().allergens; track allergen.id) {
              <li hlmBadge variant="outline">{{ allergen.name }}</li>
            }
          </ul>
        }
      </div>
    </article>
  `,
})
export class DishCard {
  readonly dish = input.required<ProductResponse>();
  /** Clamp the description to two lines (menu previews). */
  readonly compact = input(false, { transform: booleanAttribute });
  /** Load the photo eagerly (cards visible on first paint). */
  readonly priority = input(false, { transform: booleanAttribute });

  protected readonly imageFailed = signal(false);

  protected readonly hasTags = computed(() => {
    const dish = this.dish();
    return !dish.isAvailable || dish.isVegetarian || dish.isVegan || dish.allergens.length > 0;
  });
}
