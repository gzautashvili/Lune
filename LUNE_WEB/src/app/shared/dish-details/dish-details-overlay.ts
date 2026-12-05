import { Component, computed, linkedSignal, model } from '@angular/core';
import type { ProductResponse } from '@core/api/api.types';
import { injectMediaQuery } from '@core/layout/media-query';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmSheetImports } from '@spartan-ng/helm/sheet';
import { DishDetails } from './dish-details';

@Component({
  selector: 'app-dish-details-overlay',
  imports: [HlmDialogImports, HlmSheetImports, DishDetails],
  template: `
    <hlm-dialog [state]="dialogState()" (closed)="dish.set(null)">
      <hlm-dialog-content
        *hlmDialogPortal="let ctx"
        class="block w-[55rem] max-w-[calc(100vw-4rem)] overflow-hidden p-0 shadow-lg sm:max-w-[55rem]"
        [showCloseButton]="false"
      >
        @if (shownDish(); as shown) {
          <app-dish-details [dish]="shown" layout="dialog" (closed)="ctx.close()" />
        }
      </hlm-dialog-content>
    </hlm-dialog>

    <hlm-sheet side="bottom" [state]="sheetState()" (closed)="dish.set(null)">
      <hlm-sheet-content
        *hlmSheetPortal="let ctx"
        class="max-h-[90dvh] gap-0 overflow-y-auto rounded-t-xl bg-card p-0"
        [showCloseButton]="false"
      >
        @if (shownDish(); as shown) {
          <app-dish-details [dish]="shown" layout="sheet" (closed)="ctx.close()" />
        }
      </hlm-sheet-content>
    </hlm-sheet>
  `,
})
export class DishDetailsOverlay {
  readonly dish = model<ProductResponse | null>(null);

  private readonly isWide = injectMediaQuery('(min-width: 64rem)');

  protected readonly shownDish = linkedSignal<ProductResponse | null, ProductResponse | null>({
    source: this.dish,
    computation: (dish, previous) => dish ?? previous?.value ?? null,
  });
  protected readonly dialogState = computed(() =>
    this.dish() && this.isWide() ? 'open' : 'closed',
  );
  protected readonly sheetState = computed(() =>
    this.dish() && !this.isWide() ? 'open' : 'closed',
  );
}
