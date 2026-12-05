import { NgTemplateOutlet } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { Component, computed, debounced, linkedSignal, signal } from '@angular/core';
import type { AllergenResponse, CategoryResponse, ProductResponse } from '@core/api/api.types';
import { problemMessage, toProblemDetails } from '@core/http/problem-details';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideSearch, lucideSettings2 } from '@ng-icons/lucide';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmCard } from '@spartan-ng/helm/card';
import { HlmInput } from '@spartan-ng/helm/input';
import { HlmLabel } from '@spartan-ng/helm/label';
import { HlmSeparator } from '@spartan-ng/helm/separator';
import { HlmSheetImports } from '@spartan-ng/helm/sheet';
import { HlmSwitch } from '@spartan-ng/helm/switch';
import { HlmToggleGroupImports } from '@spartan-ng/helm/toggle-group';
import { DishCard } from '@shared/dish-card/dish-card';

const ALL = 'all';

interface MenuSection {
  category: CategoryResponse;
  dishes: ProductResponse[];
}

@Component({
  selector: 'app-menu',
  imports: [
    NgTemplateOutlet,
    NgIcon,
    HlmButton,
    HlmCard,
    HlmInput,
    HlmLabel,
    HlmSeparator,
    HlmSheetImports,
    HlmSwitch,
    HlmToggleGroupImports,
    DishCard,
  ],
  providers: [provideIcons({ lucideSearch, lucideSettings2 })],
  templateUrl: './menu.html',
})
export default class Menu {
  protected readonly ALL = ALL;

  // Filters. Search, diet and allergens go to the API; the category only picks what is shown,
  // so the counts next to each category follow the other filters.
  protected readonly search = signal('');
  protected readonly vegetarian = signal(false);
  protected readonly vegan = signal(false);
  protected readonly excludedAllergenIds = signal<string[]>([]);
  protected readonly category = signal<string>(ALL);

  private readonly searchTerm = debounced(() => this.search().trim(), 300);

  protected readonly categories = httpResource<CategoryResponse[]>(() => '/api/categories');
  protected readonly allergens = httpResource<AllergenResponse[]>(() => '/api/allergens');
  protected readonly products = httpResource<ProductResponse[]>(() => {
    const params: Record<string, string | boolean | string[]> = {};
    const search = this.searchTerm.hasValue() ? this.searchTerm.value() : '';
    if (search) params['Search'] = search;
    if (this.vegetarian()) params['IsVegetarian'] = true;
    if (this.vegan()) params['IsVegan'] = true;
    if (this.excludedAllergenIds().length)
      params['ExcludeAllergenIds'] = this.excludedAllergenIds();
    return { url: '/api/products', params };
  });

  /** The last loaded dishes, kept while new filters load so the grid doesn't flash empty. */
  protected readonly dishes = linkedSignal<ProductResponse[] | undefined, ProductResponse[] | null>(
    {
      source: () => (this.products.hasValue() ? this.products.value() : undefined),
      computation: (dishes, previous) => dishes ?? previous?.value ?? null,
    },
  );

  /**
   * Dishes whose photos load eagerly: the first six of the first load (above the fold).
   * Fixed after that, because NgOptimizedImage doesn't allow `priority` to change.
   */
  protected readonly eagerDishIds = linkedSignal<ProductResponse[] | null, ReadonlySet<string>>({
    source: this.dishes,
    computation: (dishes, previous) =>
      previous?.value.size ? previous.value : new Set((dishes ?? []).slice(0, 6).map((d) => d.id)),
  });

  protected readonly errorMessage = computed(() => {
    const error = this.products.error() ?? this.categories.error();
    return error ? problemMessage(toProblemDetails(error)) : null;
  });

  protected readonly countByCategory = computed(() => {
    const counts = new Map<string, number>();
    for (const dish of this.dishes() ?? []) {
      counts.set(dish.categoryId, (counts.get(dish.categoryId) ?? 0) + 1);
    }
    return counts;
  });

  /** "All" shows a section per category that has dishes; a category shows only itself. */
  protected readonly sections = computed<MenuSection[]>(() => {
    const dishes = this.dishes() ?? [];
    const categories = this.categories.value() ?? [];
    const selected = this.category();
    return categories
      .filter((category) => selected === ALL || category.id === selected)
      .map((category) => ({
        category,
        dishes: dishes.filter((dish) => dish.categoryId === category.id),
      }))
      .filter((section) => selected !== ALL || section.dishes.length > 0);
  });

  protected readonly shownCount = computed(() =>
    this.sections().reduce((sum, section) => sum + section.dishes.length, 0),
  );

  protected readonly activeFilterCount = computed(
    () => Number(this.vegetarian()) + Number(this.vegan()) + this.excludedAllergenIds().length,
  );

  protected selectCategory(value: unknown): void {
    if (typeof value === 'string') this.category.set(value);
  }

  protected setExcludedAllergens(value: unknown): void {
    this.excludedAllergenIds.set(Array.isArray(value) ? value : []);
  }

  protected clearFilters(): void {
    this.search.set('');
    this.vegetarian.set(false);
    this.vegan.set(false);
    this.excludedAllergenIds.set([]);
    this.category.set(ALL);
  }

  protected dishesLabel(count: number): string {
    return `${count} ${count === 1 ? 'dish' : 'dishes'}`;
  }
}
