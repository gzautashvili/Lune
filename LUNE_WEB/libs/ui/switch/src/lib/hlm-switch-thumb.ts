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
        'pointer-events-none block rounded-full bg-background ring-0 transition-transform group-data-[size=default]/switch:size-5 group-data-[size=sm]/switch:size-3 group-data-[size=default]/switch:data-checked:ltr:translate-x-[21px] group-data-[size=sm]/switch:data-checked:ltr:translate-x-[9px] group-data-[size=default]/switch:data-checked:rtl:-translate-x-[21px] group-data-[size=sm]/switch:data-checked:rtl:-translate-x-[9px] dark:data-checked:bg-primary-foreground data-unchecked:ltr:translate-x-px data-unchecked:rtl:-translate-x-px dark:data-unchecked:bg-foreground',
    );
  }
}
