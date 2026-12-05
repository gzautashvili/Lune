import { Component, booleanAttribute, computed, input } from '@angular/core';
import type { FieldTree } from '@angular/forms/signals';

@Component({
  selector: 'app-field-error',
  host: { class: 'contents', '[attr.id]': 'null' },
  template: `
    @if (message(); as message) {
      <p
        [id]="id()"
        class="text-xs leading-4 text-destructive"
        [attr.role]="alert() ? 'alert' : null"
      >
        {{ message }}
      </p>
    } @else {
      <ng-content />
    }
  `,
})
export class FieldError {
  readonly field = input.required<FieldTree<unknown>>();
  readonly id = input.required<string>();
  readonly alert = input(false, { transform: booleanAttribute });

  protected readonly message = computed(() => {
    const state = this.field()();
    return state.touched() && state.invalid() ? state.errors()[0]?.message : null;
  });
}
