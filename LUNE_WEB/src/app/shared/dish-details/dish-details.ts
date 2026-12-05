import { CurrencyPipe, NgOptimizedImage, NgTemplateOutlet } from '@angular/common';
import { Component, computed, input, output, linkedSignal } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { ProductResponse } from '@core/api/api.types';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCalendar, lucideInfo, lucideUtensils, lucideX } from '@ng-icons/lucide';
import { HlmBadge } from '@spartan-ng/helm/badge';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmDialogDescription, HlmDialogTitle } from '@spartan-ng/helm/dialog';
import { HlmSheetDescription, HlmSheetTitle } from '@spartan-ng/helm/sheet';

@Component({
  selector: 'app-dish-details',
  imports: [
    CurrencyPipe,
    NgOptimizedImage,
    NgTemplateOutlet,
    RouterLink,
    NgIcon,
    HlmBadge,
    HlmButton,
    HlmDialogTitle,
    HlmDialogDescription,
    HlmSheetTitle,
    HlmSheetDescription,
  ],
  providers: [provideIcons({ lucideCalendar, lucideInfo, lucideUtensils, lucideX })],
  host: {
    class: 'relative flex',
    '[class.flex-col]': "layout() === 'sheet'",
  },
  template: `
    @let d = dish();
    @let isSheet = layout() === 'sheet';

    <div
      class="relative flex shrink-0 items-center justify-center bg-muted"
      [class]="isSheet ? 'h-50 rounded-t-xl' : 'w-95 self-stretch'"
    >
      <ng-icon name="lucideUtensils" size="40" class="text-brass" aria-hidden="true" />
      @if (d.imageUrl && !imageFailed()) {
        <img
          [ngSrc]="d.imageUrl"
          alt=""
          fill
          ngSrcset="250w, 330w, 500w, 960w"
          [sizes]="isSheet ? '100vw' : '40vw'"
          class="object-cover transition-opacity duration-300 motion-reduce:transition-none"
          [class.opacity-0]="!imageLoaded()"
          (load)="imageLoaded.set(true)"
          [class.rounded-t-xl]="isSheet"
          [class.grayscale]="!d.isAvailable"
          (error)="imageFailed.set(true)"
        />
      }
      @if (isSheet) {
        <span
          class="absolute top-2 left-1/2 h-1 w-10 -translate-x-1/2 rounded-full bg-foreground/15"
          aria-hidden="true"
        ></span>
      }
    </div>

    <button
      hlmBtn
      type="button"
      size="icon"
      class="absolute top-3 right-3"
      [variant]="isSheet ? 'outline' : 'ghost'"
      [class.top-4]="isSheet"
      [class.right-4]="isSheet"
      (click)="closed.emit()"
    >
      <ng-icon name="lucideX" aria-hidden="true" />
      <span class="sr-only">Close</span>
    </button>

    <div class="flex min-w-0 flex-1 flex-col" [class]="isSheet ? 'gap-4 p-5' : 'gap-5 p-8 pr-14'">
      <div class="flex flex-col gap-2">
        <p class="flex items-center gap-2 eyebrow">
          {{ d.categoryName }}
          @if (!d.isAvailable) {
            <span hlmBadge variant="destructive" class="tracking-normal normal-case">Sold out</span>
          }
        </p>
        <div class="flex items-baseline gap-4">
          @if (isSheet) {
            <h2 hlmSheetTitle class="flex-1 font-serif text-2xl leading-8 font-normal">
              {{ d.name }}
            </h2>
          } @else {
            <h2 hlmDialogTitle class="flex-1 font-serif text-3xl leading-9 font-normal">
              {{ d.name }}
            </h2>
          }
          <p
            class="shrink-0 font-serif font-medium text-primary"
            [class]="isSheet ? 'text-xl leading-7' : 'text-2xl leading-8'"
          >
            {{ d.price | currency: 'USD' : 'symbol' : '1.0-2' }}
          </p>
        </div>
      </div>

      @if (isSheet) {
        <p hlmSheetDescription class="text-base leading-6 text-muted-foreground">
          {{ d.description }}
        </p>
      } @else {
        <p hlmDialogDescription class="text-base leading-6 text-muted-foreground">
          {{ d.description }}
        </p>
      }

      <hr class="border-border" />

      <section aria-labelledby="dish-allergens" class="flex flex-col gap-3">
        <h3 id="dish-allergens" class="font-sans text-sm leading-5 font-semibold">
          {{ hasDiet() ? 'Diet and allergens' : 'Allergens' }}
        </h3>
        @if (hasDiet() || d.allergens.length) {
          <ul class="flex flex-wrap gap-2">
            @if (d.isVegetarian) {
              <li hlmBadge variant="secondary">Vegetarian</li>
            }
            @if (d.isVegan) {
              <li hlmBadge variant="secondary">Vegan</li>
            }
            @for (allergen of d.allergens; track allergen.id) {
              <li hlmBadge variant="outline">{{ allergen.name }}</li>
            }
          </ul>
        } @else {
          <p class="text-sm leading-5 text-muted-foreground">No allergens listed.</p>
        }
        <p class="flex items-center gap-2 text-xs leading-4 text-muted-foreground">
          <ng-icon name="lucideInfo" size="16" class="shrink-0" aria-hidden="true" />
          Tell your server about any allergy before you order.
        </p>
      </section>

      @if (!isSheet) {
        <div class="flex justify-end gap-3 pt-2">
          <button hlmBtn type="button" variant="outline" (click)="closed.emit()">Close</button>
          <ng-container *ngTemplateOutlet="book" />
        </div>
      }
    </div>

    @if (isSheet) {
      <div class="sticky bottom-0 border-t bg-card p-5">
        <ng-container *ngTemplateOutlet="book; context: { $implicit: 'w-full' }" />
      </div>
    }

    <ng-template #book let-width>
      <a
        hlmBtn
        routerLink="/book"
        [size]="isSheet ? 'lg' : 'default'"
        [class]="width ?? ''"
        (click)="closed.emit()"
      >
        <ng-icon name="lucideCalendar" aria-hidden="true" />
        Book a table
      </a>
    </ng-template>
  `,
})
export class DishDetails {
  readonly dish = input.required<ProductResponse>();
  readonly layout = input<'dialog' | 'sheet'>('dialog');
  readonly closed = output<void>();

  protected readonly imageFailed = linkedSignal({
    source: () => this.dish().imageUrl,
    computation: () => false,
  });
  protected readonly imageLoaded = linkedSignal({
    source: () => this.dish().imageUrl,
    computation: () => false,
  });
  protected readonly hasDiet = computed(() => this.dish().isVegetarian || this.dish().isVegan);
}
