import {
  CdkDrag,
  CdkDragDrop,
  CdkDragHandle,
  CdkDragPlaceholder,
  CdkDropList,
  moveItemInArray,
} from '@angular/cdk/drag-drop';
import { HttpClient, httpResource } from '@angular/common/http';
import {
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  linkedSignal,
  signal,
  viewChild,
  viewChildren,
} from '@angular/core';
import {
  FormField,
  FormRoot,
  type FieldTree,
  type TreeValidationResult,
  form,
  validate,
} from '@angular/forms/signals';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideArrowLeft,
  lucideCheck,
  lucideCircleAlert,
  lucideGripVertical,
  lucideInfo,
  lucidePencil,
  lucidePlus,
  lucideTrash2,
  lucideX,
} from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertImports } from '@spartan-ng/helm/alert';
import { HlmAlertDialog, HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmInput } from '@spartan-ng/helm/input';
import { HlmLabel } from '@spartan-ng/helm/label';
import { HlmTooltip } from '@spartan-ng/helm/tooltip';
import { firstValueFrom } from 'rxjs';
import type { CategoryRequest, CategoryResponse, ProductResponse } from '@core/api/api.types';
import { firstProblemMessage, problemMessage, toProblemDetails } from '@core/http/problem-details';
import { ERROR_TOAST } from '@core/toast/error-toast';
import { FieldError } from '@shared/field-error/field-error';
import { PluralPipe, plural } from '@shared/plural';

@Component({
  selector: 'app-categories',
  imports: [
    CdkDropList,
    CdkDrag,
    CdkDragHandle,
    CdkDragPlaceholder,
    RouterLink,
    FormField,
    FormRoot,
    FieldError,
    PluralPipe,
    NgIcon,
    HlmAlertImports,
    HlmAlertDialogImports,
    HlmButton,
    HlmInput,
    HlmLabel,
    HlmTooltip,
  ],
  providers: [
    provideIcons({
      lucideArrowLeft,
      lucideCheck,
      lucideCircleAlert,
      lucideGripVertical,
      lucideInfo,
      lucidePencil,
      lucidePlus,
      lucideTrash2,
      lucideX,
    }),
  ],
  templateUrl: './categories.html',
})
export default class Categories {
  private readonly http = inject(HttpClient);
  private readonly injector = inject(Injector);

  protected readonly categories = httpResource<CategoryResponse[]>(() => '/api/categories');
  private readonly products = httpResource<ProductResponse[]>(() => '/api/products');

  protected readonly loaded = computed(
    () => this.categories.hasValue() && this.products.hasValue(),
  );
  protected readonly failed = computed(() => !!(this.categories.error() || this.products.error()));

  protected readonly order = linkedSignal<CategoryResponse[]>(() =>
    this.categories.hasValue() ? this.categories.value() : [],
  );

  protected readonly dishCounts = computed(() => {
    const counts = new Map<string, number>();
    for (const p of this.products.hasValue() ? this.products.value() : []) {
      counts.set(p.categoryId, (counts.get(p.categoryId) ?? 0) + 1);
    }
    return counts;
  });

  protected readonly addForm = form(
    signal({ name: '' }),
    (path) => {
      validate(path.name, ({ value }) =>
        value().trim() ? undefined : { kind: 'required', message: 'Enter a name.' },
      );
    },
    { submission: { action: (f) => this.add(f) } },
  );

  protected readonly editingId = signal<string | null>(null);
  protected readonly editName = signal('');
  protected readonly saving = signal(false);
  private readonly editInput = viewChild<ElementRef<HTMLInputElement>>('editInput');
  private readonly handles = viewChildren<ElementRef<HTMLButtonElement>>('handle');

  protected readonly deleteTarget = signal<CategoryResponse | null>(null);
  protected readonly deleting = signal(false);
  private readonly deleteDialog = viewChild.required(HlmAlertDialog);

  protected readonly status = signal('');
  protected readonly previewClass = ['rounded-md', 'border', 'shadow-md'];

  protected count(category: CategoryResponse): number {
    return this.dishCounts().get(category.id) ?? 0;
  }

  protected dishesLabel(count: number): string {
    return count === 0 ? 'No dishes' : plural(count, 'dish', 'dishes');
  }

  protected deleteHint(count: number): string {
    if (count === 0) return 'Delete category';
    return count === 1
      ? 'Move or delete its dish first'
      : `Move or delete its ${count} dishes first`;
  }

  private async add(f: FieldTree<{ name: string }>): Promise<TreeValidationResult> {
    const name = f.name().value().trim();
    const sortOrder = Math.max(0, ...this.order().map((c) => c.sortOrder)) + 1;
    try {
      await firstValueFrom(
        this.http.post('/api/categories', { name, sortOrder } satisfies CategoryRequest),
      );
      toast.success(`${name} is added.`);
      f().reset({ name: '' });
      this.categories.reload();
      return undefined;
    } catch (e) {
      return {
        kind: 'server',
        message: firstProblemMessage(toProblemDetails(e)),
        fieldTree: f.name,
      };
    }
  }

  protected startRename(category: CategoryResponse): void {
    this.editingId.set(category.id);
    this.editName.set(category.name);
    afterNextRender(() => this.editInput()?.nativeElement.select(), { injector: this.injector });
  }

  protected cancelRename(): void {
    this.editingId.set(null);
  }

  protected onEditName(event: Event): void {
    this.editName.set((event.target as HTMLInputElement).value);
  }

  protected async saveRename(category: CategoryResponse): Promise<void> {
    const name = this.editName().trim();
    if (!name || name === category.name) {
      this.cancelRename();
      return;
    }
    this.saving.set(true);
    try {
      await this.put(category, { name, sortOrder: category.sortOrder });
      toast.success(`${category.name} is renamed to ${name}.`);
      this.editingId.set(null);
      this.categories.reload();
    } catch (e) {
      toast.error(firstProblemMessage(toProblemDetails(e)), ERROR_TOAST);
    } finally {
      this.saving.set(false);
    }
  }

  protected drop(event: CdkDragDrop<CategoryResponse[]>): void {
    if (event.previousIndex === event.currentIndex) return;
    void this.reorder(event.previousIndex, event.currentIndex);
  }

  protected moveWithKey(event: Event, index: number, step: number): void {
    event.preventDefault();
    const target = index + step;
    if (target < 0 || target >= this.order().length) return;
    void this.reorder(index, target, true);
  }

  private async reorder(from: number, to: number, keepFocus = false): Promise<void> {
    const list = [...this.order()];
    moveItemInArray(list, from, to);
    const moved = list[to];
    this.order.set(list);
    this.status.set(`${moved.name} moved to position ${to + 1} of ${list.length}.`);
    if (keepFocus) {
      afterNextRender(
        () =>
          this.handles()
            .find((handle) => handle.nativeElement.id === `handle-${moved.id}`)
            ?.nativeElement.focus(),
        { injector: this.injector },
      );
    }
    const changed = list
      .map((category, i) => ({ category, sortOrder: i + 1 }))
      .filter(({ category, sortOrder }) => category.sortOrder !== sortOrder);
    try {
      await Promise.all(
        changed.map(({ category, sortOrder }) =>
          this.put(category, { name: category.name, sortOrder }),
        ),
      );
    } catch (e) {
      toast.error(problemMessage(toProblemDetails(e)), ERROR_TOAST);
    } finally {
      this.categories.reload();
    }
  }

  protected askDelete(category: CategoryResponse): void {
    if (this.count(category) > 0) return;
    this.deleteTarget.set(category);
    this.deleteDialog().open();
  }

  protected async confirmDelete(close: () => void): Promise<void> {
    const category = this.deleteTarget();
    if (!category) return;
    this.deleting.set(true);
    try {
      await firstValueFrom(this.http.delete(`/api/categories/${category.id}`));
      toast.success(`${category.name} is deleted.`);
      close();
    } catch (e) {
      toast.error(problemMessage(toProblemDetails(e)), ERROR_TOAST);
    } finally {
      this.deleting.set(false);
      this.categories.reload();
      this.products.reload();
    }
  }

  private put(category: CategoryResponse, body: CategoryRequest): Promise<unknown> {
    return firstValueFrom(this.http.put(`/api/categories/${category.id}`, body));
  }
}
