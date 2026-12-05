import { Component, input } from '@angular/core';
import { NgIcon } from '@ng-icons/core';

@Component({
  selector: 'app-empty-state',
  imports: [NgIcon],
  host: { class: 'flex flex-col items-center gap-4 px-6 py-12 text-center' },
  template: `
    <span class="flex size-12 items-center justify-center rounded-full bg-muted" aria-hidden="true">
      <ng-icon [name]="icon()" size="20" class="text-[20px]" />
    </span>
    <div class="flex flex-col gap-1.5">
      <h2 class="font-serif text-xl leading-7 font-medium text-balance">{{ heading() }}</h2>
      <p class="mx-auto max-w-md text-sm leading-5 text-pretty text-muted-foreground">
        <ng-content select="[description]" />
      </p>
    </div>
    <ng-content />
  `,
})
export class EmptyState {
  readonly icon = input.required<string>();
  readonly heading = input.required<string>();
}
