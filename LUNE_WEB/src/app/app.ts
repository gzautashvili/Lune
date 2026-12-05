import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { HlmToaster } from '@spartan-ng/helm/sonner';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, HlmToaster],
  template: `
    <router-outlet />
    <hlm-toaster position="bottom-right" [toastOptions]="toastOptions" />
  `,
})
export class App {
  protected readonly toastOptions = {
    classes: {
      toast:
        'rounded-lg! border-border! bg-card! p-4! gap-3! items-start! font-sans! shadow-md! [&_[data-icon]]:mt-0.5 [&_[data-icon]]:text-foreground',
      title: 'text-sm! leading-5! font-semibold! text-foreground',
      description: 'text-sm! leading-5! text-muted-foreground!',
      success: '[&_[data-icon]]:text-status-completed!',
      error:
        'border-destructive! [&_[data-icon]]:text-destructive! [&_[data-title]]:text-destructive!',
      closeButton: 'bg-card! border-border!',
    },
  };
}
