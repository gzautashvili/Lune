import { NgOptimizedImage } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import {
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import {
  FormField,
  type FieldTree,
  type ValidationError,
  form,
  maxLength,
  min,
  pattern,
  required,
  submit,
  validate,
} from '@angular/forms/signals';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideCheck,
  lucideCircleAlert,
  lucideImage,
  lucideLink,
  lucideUtensils,
} from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertImports } from '@spartan-ng/helm/alert';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmInput } from '@spartan-ng/helm/input';
import { HlmLabel } from '@spartan-ng/helm/label';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmSwitch } from '@spartan-ng/helm/switch';
import { HlmTextarea } from '@spartan-ng/helm/textarea';
import { HlmToggleGroupImports } from '@spartan-ng/helm/toggle-group';
import { firstValueFrom } from 'rxjs';
import type {
  AllergenResponse,
  CategoryResponse,
  ProductRequest,
  ProductResponse,
} from '@core/api/api.types';
import { problemMessage, toProblemDetails } from '@core/http/problem-details';

interface DishModel {
  name: string;
  price: number;
  categoryId: string;
  description: string;
  imageUrl: string;
  isVegetarian: boolean;
  isVegan: boolean;
  allergenIds: string[];
  isAvailable: boolean;
}

function toModel(dish: ProductResponse | null, categoryId: string): DishModel {
  return dish
    ? {
        name: dish.name,
        price: dish.price,
        categoryId: dish.categoryId,
        description: dish.description,
        imageUrl: dish.imageUrl,
        isVegetarian: dish.isVegetarian,
        isVegan: dish.isVegan,
        allergenIds: dish.allergens.map((a) => a.id),
        isAvailable: dish.isAvailable,
      }
    : {
        name: '',
        price: Number.NaN,
        categoryId,
        description: '',
        imageUrl: '',
        isVegetarian: false,
        isVegan: false,
        allergenIds: [],
        isAvailable: true,
      };
}

@Component({
  selector: 'app-dish-form',
  imports: [
    NgOptimizedImage,
    FormField,
    NgIcon,
    HlmAlertImports,
    HlmButton,
    HlmInput,
    HlmLabel,
    HlmSelectImports,
    HlmSwitch,
    HlmTextarea,
    HlmToggleGroupImports,
  ],
  providers: [
    provideIcons({ lucideCheck, lucideCircleAlert, lucideImage, lucideLink, lucideUtensils }),
  ],
  host: { class: 'block' },
  templateUrl: './dish-form.html',
})
export class DishForm {
  private readonly http = inject(HttpClient);

  readonly dish = input<ProductResponse | null>(null);
  readonly categories = input.required<CategoryResponse[]>();
  readonly allergens = input.required<AllergenResponse[]>();
  readonly preferredCategoryId = input<string | null>(null);
  readonly saved = output<string>();
  readonly cancelled = output();

  private readonly nameInput = viewChild<ElementRef<HTMLInputElement>>('nameInput');

  private readonly dishId = computed(() => this.dish()?.id ?? null);

  private readonly model = linkedSignal<string | null, DishModel>({
    source: this.dishId,
    computation: () =>
      untracked(() =>
        toModel(this.dish(), this.preferredCategoryId() ?? this.categories()[0]?.id ?? ''),
      ),
  });

  protected readonly imageFailed = linkedSignal({
    source: () => this.model().imageUrl,
    computation: () => false,
  });

  protected readonly dishForm = form(this.model, (path) => {
    required(path.name, { message: 'Enter the dish’s name.' });
    maxLength(path.name, 150, { message: 'Use at most 150 characters.' });
    validate(path.price, ({ value }) =>
      Number.isFinite(value()) ? undefined : { kind: 'required', message: 'Enter a price.' },
    );
    min(path.price, 0.01, { message: 'The price must be more than 0.' });
    required(path.categoryId, { message: 'Choose a category.' });
    required(path.description, { message: 'Enter a description.' });
    maxLength(path.description, 1000, { message: 'Use at most 1000 characters.' });
    required(path.imageUrl, { message: 'Enter an image URL.' });
    pattern(path.imageUrl, /^https?:\/\/\S+$/, {
      message: 'Use a full http or https link.',
    });
    maxLength(path.imageUrl, 500, { message: 'Use at most 500 characters.' });
    validate(path.imageUrl, () =>
      this.imageFailed()
        ? {
            kind: 'image',
            message:
              'This link doesn’t open an image. Use a direct image link (ends in .jpg, .png or .webp).',
          }
        : undefined,
    );
  });

  protected readonly problem = signal<string | null>(null);
  protected readonly showImage = computed(
    () => /^https?:\/\/\S+$/.test(this.model().imageUrl) && !this.imageFailed(),
  );

  protected readonly categoryLabel = (id: string | null): string =>
    this.categories().find((c) => c.id === id)?.name ?? '';

  constructor() {
    effect(() => {
      const available = this.dish()?.isAvailable;
      if (available === undefined) return;
      untracked(() => {
        const field = this.dishForm.isAvailable();
        if (!field.dirty()) field.value.set(available);
      });
    });
  }

  focusName(): void {
    this.nameInput()?.nativeElement.focus();
  }

  protected setCategory(id: string | null | undefined): void {
    if (!id) return;
    this.dishForm.categoryId().value.set(id);
    this.dishForm.categoryId().markAsDirty();
  }

  protected setVegetarian(on: boolean): void {
    this.model.update((m) => ({ ...m, isVegetarian: on, isVegan: on && m.isVegan }));
    this.dishForm.isVegetarian().markAsDirty();
  }

  protected setVegan(on: boolean): void {
    this.model.update((m) => ({ ...m, isVegan: on, isVegetarian: on || m.isVegetarian }));
    this.dishForm.isVegan().markAsDirty();
  }

  protected setAllergens(value: unknown): void {
    if (!Array.isArray(value)) return;
    this.dishForm.allergenIds().value.set(value.filter((v): v is string => typeof v === 'string'));
    this.dishForm.allergenIds().markAsDirty();
  }

  protected setAvailable(on: boolean): void {
    this.dishForm.isAvailable().value.set(on);
    this.dishForm.isAvailable().markAsDirty();
  }

  protected cancel(): void {
    this.problem.set(null);
    this.dishForm().reset(toModel(this.dish(), this.model().categoryId));
    this.cancelled.emit();
  }

  protected async save(event: Event): Promise<void> {
    event.preventDefault();
    this.problem.set(null);
    await submit(this.dishForm, async (f) => {
      const m = f().value();
      const dish = this.dish();
      const request: ProductRequest = {
        name: m.name.trim(),
        description: m.description.trim(),
        price: m.price,
        imageUrl: m.imageUrl.trim(),
        categoryId: m.categoryId,
        isVegetarian: m.isVegetarian,
        isVegan: m.isVegan,
        allergenIds: m.allergenIds,
      };
      try {
        let id = dish?.id;
        if (id) {
          await firstValueFrom(this.http.put(`/api/products/${id}`, request));
        } else {
          id = await firstValueFrom(this.http.post<string>('/api/products', request));
        }
        const availabilityChanged = dish
          ? this.dishForm.isAvailable().dirty() && m.isAvailable !== dish.isAvailable
          : !m.isAvailable;
        if (availabilityChanged) {
          await firstValueFrom(
            this.http.patch(`/api/products/${id}/availability`, { isAvailable: m.isAvailable }),
          );
        }
        toast.success(dish ? `${request.name} is saved.` : `${request.name} is added to the menu.`);
        this.dishForm().reset(dish ? m : toModel(null, m.categoryId));
        this.saved.emit(id);
        return undefined;
      } catch (e) {
        const problem = toProblemDetails(e);
        if (problem.status === 409) {
          return {
            kind: 'server',
            message: problemMessage(problem),
            fieldTree: this.dishForm.name,
          };
        }
        const errors = this.fieldErrors(problem.errors ?? {});
        if (!errors.length) this.problem.set(problemMessage(problem));
        return errors;
      }
    });
  }

  private fieldErrors(errors: Record<string, string[]>): ValidationError.WithOptionalFieldTree[] {
    const result: ValidationError.WithOptionalFieldTree[] = [];
    const unmatched: string[] = [];
    for (const [key, messages] of Object.entries(errors)) {
      const name = (key.charAt(0).toLowerCase() + key.slice(1)) as keyof DishModel;
      const fieldTree = this.dishForm[name] as FieldTree<unknown> | undefined;
      for (const message of messages) {
        if (fieldTree) result.push({ kind: 'server', message, fieldTree });
        else unmatched.push(message);
      }
    }
    if (unmatched.length) this.problem.set(unmatched.join(' '));
    return result;
  }
}
