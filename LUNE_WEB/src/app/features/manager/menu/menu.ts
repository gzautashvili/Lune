import { CurrencyPipe } from '@angular/common';
import { HttpClient, httpResource } from '@angular/common/http';
import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideCircleAlert,
  lucideLayoutGrid,
  lucidePencil,
  lucidePlus,
  lucideSearch,
  lucideTrash2,
} from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertImports } from '@spartan-ng/helm/alert';
import { HlmAlertDialog, HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmBadge } from '@spartan-ng/helm/badge';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmInput } from '@spartan-ng/helm/input';
import { HlmLabel } from '@spartan-ng/helm/label';
import { HlmSwitch } from '@spartan-ng/helm/switch';
import { HlmToggleGroupImports } from '@spartan-ng/helm/toggle-group';
import { HlmTooltip } from '@spartan-ng/helm/tooltip';
import { firstValueFrom } from 'rxjs';
import type { AllergenResponse, CategoryResponse, ProductResponse } from '@core/api/api.types';
import { problemMessage, toProblemDetails } from '@core/http/problem-details';
import { DishForm } from './dish-form';
import { ERROR_TOAST } from '@core/toast/error-toast';

const ALL = 'all';

@Component({
  selector: 'app-manager-menu',
  imports: [
    CurrencyPipe,
    RouterLink,
    NgIcon,
    HlmAlertImports,
    HlmAlertDialogImports,
    HlmBadge,
    HlmButton,
    HlmInput,
    HlmLabel,
    HlmSwitch,
    HlmToggleGroupImports,
    HlmTooltip,
    DishForm,
  ],
  providers: [
    provideIcons({
      lucideCircleAlert,
      lucideLayoutGrid,
      lucidePencil,
      lucidePlus,
      lucideSearch,
      lucideTrash2,
    }),
  ],
  templateUrl: './menu.html',
})
export default class Menu {
  private readonly http = inject(HttpClient);

  protected readonly products = httpResource<ProductResponse[]>(() => '/api/products');
  protected readonly categories = httpResource<CategoryResponse[]>(() => '/api/categories');
  protected readonly allergens = httpResource<AllergenResponse[]>(() => '/api/allergens');

  protected readonly all = ALL;
  protected readonly search = signal('');
  protected readonly categoryFilter = signal<string>(ALL);
  protected readonly selectedId = signal<string | null>(null);
  protected readonly pending = signal<string | null>(null);
  protected readonly deleteTarget = signal<ProductResponse | null>(null);
  private readonly deleteDialog = viewChild.required(HlmAlertDialog);
  private readonly dishForm = viewChild(DishForm);

  protected readonly loaded = computed(
    () => this.products.hasValue() && this.categories.hasValue() && this.allergens.hasValue(),
  );
  protected readonly failed = computed(
    () => !!(this.products.error() || this.categories.error() || this.allergens.error()),
  );

  protected readonly allProducts = computed(() =>
    this.products.hasValue() ? this.products.value() : [],
  );
  protected readonly categoryList = computed(() =>
    this.categories.hasValue() ? this.categories.value() : [],
  );
  protected readonly allergenList = computed(() =>
    this.allergens.hasValue() ? this.allergens.value() : [],
  );

  protected readonly rows = computed(() => {
    const query = this.search().trim().toLowerCase();
    const category = this.categoryFilter();
    return this.allProducts().filter(
      (p) =>
        (category === ALL || p.categoryId === category) &&
        (!query ||
          p.name.toLowerCase().includes(query) ||
          p.description.toLowerCase().includes(query)),
    );
  });

  protected readonly selected = computed(
    () => this.allProducts().find((p) => p.id === this.selectedId()) ?? null,
  );

  protected readonly preferredCategoryId = computed(() =>
    this.categoryFilter() === ALL ? null : this.categoryFilter(),
  );

  protected onSearch(event: Event): void {
    this.search.set((event.target as HTMLInputElement).value);
  }

  protected selectCategory(value: unknown): void {
    if (typeof value === 'string') this.categoryFilter.set(value);
  }

  protected edit(dish: ProductResponse): void {
    this.selectedId.set(dish.id);
  }

  protected addDish(): void {
    this.selectedId.set(null);
    setTimeout(() => this.dishForm()?.focusName());
  }

  protected saved(): void {
    this.products.reload();
  }

  protected async setAvailable(dish: ProductResponse, isAvailable: boolean): Promise<void> {
    this.pending.set(dish.id);
    try {
      await firstValueFrom(
        this.http.patch(`/api/products/${dish.id}/availability`, { isAvailable }),
      );
      toast.success(
        isAvailable ? `${dish.name} is back on the menu.` : `${dish.name} is shown as sold out.`,
      );
    } catch (e) {
      toast.error(problemMessage(toProblemDetails(e)), ERROR_TOAST);
    } finally {
      this.pending.set(null);
      this.products.reload();
    }
  }

  protected askDelete(dish: ProductResponse): void {
    this.deleteTarget.set(dish);
    this.deleteDialog().open();
  }

  protected async confirmDelete(close: () => void): Promise<void> {
    const dish = this.deleteTarget();
    if (!dish) return;
    this.pending.set(dish.id);
    try {
      await firstValueFrom(this.http.delete(`/api/products/${dish.id}`));
      toast.success(`${dish.name} is deleted.`);
      if (this.selectedId() === dish.id) this.selectedId.set(null);
      close();
    } catch (e) {
      toast.error(problemMessage(toProblemDetails(e)), ERROR_TOAST);
    } finally {
      this.pending.set(null);
      this.products.reload();
    }
  }

  protected dietTags(dish: ProductResponse): string[] {
    return [dish.isVegetarian ? 'Vegetarian' : null, dish.isVegan ? 'Vegan' : null].filter(
      (tag): tag is string => tag !== null,
    );
  }
}
