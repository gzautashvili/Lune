import { Component, ElementRef, computed, inject, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  IsActiveMatchOptions,
  NavigationEnd,
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
} from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideArmchair,
  lucideClipboardList,
  lucideLayoutGrid,
  lucideLock,
  lucideLogOut,
  lucideMessageSquare,
  lucideMoon,
  lucideSettings2,
  lucideUserPlus,
  lucideUsers,
  lucideUtensils,
} from '@ng-icons/lucide';
import { HlmAvatarImports } from '@spartan-ng/helm/avatar';
import { HlmBadge } from '@spartan-ng/helm/badge';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { AuthService } from '@core/auth/auth.service';
import { initials } from '@shared/initials';
import { filter } from 'rxjs';
import { ChangePasswordForm } from './change-password/change-password-form';

interface NavLink {
  path: string;
  label: string;
  icon: string;
  managerOnly?: boolean;
}

@Component({
  selector: 'app-staff-layout',
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    NgIcon,
    HlmAvatarImports,
    HlmBadge,
    HlmDialogImports,
    ChangePasswordForm,
  ],
  providers: [
    provideIcons({
      lucideArmchair,
      lucideClipboardList,
      lucideLayoutGrid,
      lucideLock,
      lucideLogOut,
      lucideMessageSquare,
      lucideMoon,
      lucideSettings2,
      lucideUserPlus,
      lucideUsers,
      lucideUtensils,
    }),
  ],
  templateUrl: './staff-layout.html',
})
export class StaffLayout {
  protected readonly auth = inject(AuthService);
  private readonly main = viewChild.required<ElementRef<HTMLElement>>('main');

  private readonly allLinks: NavLink[] = [
    { path: '/staff', label: 'Day sheet', icon: 'lucideClipboardList' },
    { path: '/staff/walk-in', label: 'Walk-in', icon: 'lucideUserPlus' },
    { path: '/staff/tables', label: 'Tables', icon: 'lucideLayoutGrid' },
    { path: '/staff/manager/menu', label: 'Menu', icon: 'lucideUtensils', managerOnly: true },
    {
      path: '/staff/manager/settings',
      label: 'Settings',
      icon: 'lucideSettings2',
      managerOnly: true,
    },
    { path: '/staff/manager/staff', label: 'Staff', icon: 'lucideUsers', managerOnly: true },
    {
      path: '/staff/manager/reviews',
      label: 'Reviews',
      icon: 'lucideMessageSquare',
      managerOnly: true,
    },
  ];

  protected readonly exactPath: IsActiveMatchOptions = {
    paths: 'exact',
    queryParams: 'ignored',
    matrixParams: 'ignored',
    fragment: 'ignored',
  };
  protected readonly subPath: IsActiveMatchOptions = { ...this.exactPath, paths: 'subset' };

  protected readonly initials = computed(() => initials(this.auth.user()?.name ?? ''));

  protected readonly links = computed(() => {
    const manager = this.auth.isManager();
    return this.allLinks
      .filter((link) => !link.managerOnly || manager)
      .map((link) =>
        manager && link.path === '/staff/tables'
          ? { ...link, path: '/staff/manager/tables' }
          : link,
      );
  });

  constructor() {
    inject(Router)
      .events.pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.main().nativeElement.scrollTo({ top: 0 }));
  }
}
