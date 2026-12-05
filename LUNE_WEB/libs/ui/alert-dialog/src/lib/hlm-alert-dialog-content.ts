import { Directive, inject, input } from '@angular/core';
import { BrnDialogRef } from '@spartan-ng/brain/dialog';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
  selector: '[hlmAlertDialogContent],hlm-alert-dialog-content',
  exportAs: 'hlmAlertDialogContent',
  host: {
    'data-slot': 'alert-dialog-content',
    '[attr.data-state]': 'state()',
    '[attr.data-size]': 'size()',
  },
})
export class HlmAlertDialogContent {
  private readonly _dialogRef = inject(BrnDialogRef);
  public readonly state = this._dialogRef.state;

  public readonly size = input<'sm' | 'default'>('default');

  constructor() {
    classes(
      () =>
        'group/alert-dialog-content grid w-[calc(100vw-2rem)] gap-5 rounded-xl bg-card p-6 text-popover-foreground shadow-lg ring-1 ring-border duration-100 outline-none data-[size=default]:max-w-[calc(100vw-2rem)] data-[size=sm]:max-w-xs data-[size=default]:sm:max-w-[27.5rem] data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95',
    );
  }
}
