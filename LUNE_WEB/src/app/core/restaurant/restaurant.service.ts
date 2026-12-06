import { httpResource } from '@angular/common/http';
import { Service, computed } from '@angular/core';
import type { SettingsResponse } from '@core/api/api.types';
import { utcTimeToLocal } from '@core/time/local-time';
import { plural } from '@shared/plural';

@Service()
export class RestaurantService {
  readonly settings = httpResource<SettingsResponse>(() => '/api/restaurant');

  readonly openingHours = computed(() => {
    const settings = this.settings.value();
    return settings
      ? `${utcTimeToLocal(settings.opensAt)} – ${utcTimeToLocal(settings.closesAt)}`
      : null;
  });

  readonly addressLines = computed(() => {
    const address = this.settings.value()?.address;
    if (!address) return null;
    const comma = address.indexOf(', ');
    return comma === -1
      ? { street: address, city: '' }
      : { street: address.slice(0, comma), city: address.slice(comma + 2) };
  });

  readonly street = computed(() => this.addressLines()?.street.replace(/^\d+\s+/, '') ?? null);

  readonly displayPhone = computed(() => {
    const phone = this.settings.value()?.phone;
    return phone ? formatGeorgianPhone(phone) : null;
  });
}

export function formatDuration(minutes: number): string {
  if (minutes % 60 !== 0) return `${minutes} minutes`;
  const hours = minutes / 60;
  return plural(hours, 'hour');
}

function formatGeorgianPhone(phone: string): string {
  const parts =
    /^\+995(5\d{2})(\d{2})(\d{2})(\d{2})$/.exec(phone) ??
    /^\+995(\d{2})(\d{3})(\d{2})(\d{2})$/.exec(phone);
  return parts ? `+995 ${parts.slice(1).join(' ')}` : phone;
}
