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
  FormRoot,
  type FieldTree,
  type TreeValidationResult,
  form,
  maxLength,
  min,
  pattern,
  required,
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
import { problemMessage, serverErrors, toProblemDetails } from '@core/http/problem-details';
import { FieldError } from '@shared/field-error/field-error';

const IMAGE_URL = /^https?:\/\/\S+$/;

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
    FormRoot,
    FieldError,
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
  readonly saved = output();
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

  private readonly imageUrl = computed(() => this.model().imageUrl);
  protected readonly imageFailed = linkedSignal({
    source: this.imageUrl,
    computation: () => false,
  });

  protected readonly dishForm = form(
    this.model,
    (path) => {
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
      pattern(path.imageUrl, IMAGE_URL, { message: 'Use a full http or https link.' });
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
    },
    { submission: { action: (f) => this.save(f), onInvalid: () => this.problem.set(null) } },
  );

  protected readonly problem = signal<string | null>(null);
  protected readonly showImage = computed(
    () => IMAGE_URL.test(this.model().imageUrl) && !this.imageFailed(),
  );

  protected readonly categoryLabel = (id: string | null): string =>
    this.categories().find((c) => c.id === id)?.name ?? '';

  constructor() {
    effect(() => {
      this.dishId();
      untracked(() => {
        this.problem.set(null);
        this.dishForm().reset();
      });
    });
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

  private async save(f: FieldTree<DishModel>): Promise<TreeValidationResult> {
    this.problem.set(null);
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
      if (dish) {
        await firstValueFrom(this.http.put(`/api/products/${dish.id}`, request));
        if (f.isAvailable().dirty() && m.isAvailable !== dish.isAvailable) {
          await firstValueFrom(
            this.http.patch(`/api/products/${dish.id}/availability`, {
              isAvailable: m.isAvailable,
            }),
          );
        }
      } else {
        await firstValueFrom(this.http.post('/api/products', request));
      }
      toast.success(dish ? `${request.name} is saved.` : `${request.name} is added to the menu.`);
      this.dishForm().reset(dish ? m : toModel(null, m.categoryId));
      this.saved.emit();
      return undefined;
    } catch (e) {
      const problem = toProblemDetails(e);
      if (problem.status === 409) {
        return { kind: 'server', message: problemMessage(problem), fieldTree: f.name };
      }
      const { errors, message } = serverErrors(f, problem);
      this.problem.set(message);
      return errors;
    }
  }
}
