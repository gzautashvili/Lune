import { Directive } from '@angular/core';
import { BrnComboboxSeparator } from '@spartan-ng/brain/combobox';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
  selector: '[hlmComboboxSeparator]',
  exportAs: 'hlmComboboxSeparator',
  hostDirectives: [{ directive: BrnComboboxSeparator, inputs: ['orientation'] }],
  host: { 'data-slot': 'combobox-separator' },
})
export class HlmComboboxSeparator {
  constructor() {
    classes(() => '-mx-1 my-1 h-px bg-border');
  }
}
