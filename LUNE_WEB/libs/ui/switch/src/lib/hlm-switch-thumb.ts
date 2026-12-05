import { Directive } from '@angular/core';
import { BrnSwitchThumb } from '@spartan-ng/brain/switch';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
  selector: '[hlmSwitchThumb],hlm-switch-thumb',
  exportAs: 'hlmSwitchThumb',
  hostDirectives: [BrnSwitchThumb],
  host: { 'data-slot': 'switch-thumb' },
})
export class HlmSwitchThumb {
  constructor() {
    classes(
      () =>
        'bg-background dark:data-unchecked:bg-foreground dark:data-checked:bg-primary-foreground rounded-full group-data-[size=default]/switch:size-5 group-data-[size=sm]/switch:size-3 data-unchecked:ltr:translate-x-px data-unchecked:rtl:-translate-x-px group-data-[size=default]/switch:data-checked:ltr:translate-x-[21px] group-data-[size=default]/switch:data-checked:rtl:-translate-x-[21px] group-data-[size=sm]/switch:data-checked:ltr:translate-x-[9px] group-data-[size=sm]/switch:data-checked:rtl:-translate-x-[9px] pointer-events-none block ring-0 transition-transform',
    );
  }
}
