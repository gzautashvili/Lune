import { httpResource } from '@angular/common/http';
import { Service, computed } from '@angular/core';
import type { SettingsResponse } from '@core/api/api.types';

@Service()
export class RestaurantService {
  readonly settings = httpResource<SettingsResponse>(() => '/api/restaurant');

  readonly openingHours = computed(() => {
    const settings = this.settings.value();
    return settings ? `${hhmm(settings.opensAt)} – ${hhmm(settings.closesAt)}` : null;
  });

  readonly addressLines = computed(() => {
    const address = this.settings.value()?.address;
    if (!address) return null;
    const comma = address.indexOf(', ');
    return comma === -1
      ? { street: address, city: '' }
      : { street: address.slice(0, comma), city: address.slice(comma + 2) };
  });

  readonly displayPhone = computed(() => {
    const phone = this.settings.value()?.phone;
    if (!phone) return null;
    const georgian = /^\+995(\d{2})(\d{3})(\d{2})(\d{2})$/.exec(phone);
    return georgian ? `+995 ${georgian.slice(1).join(' ')}` : phone;
  });
}

function hhmm(time: string): string {
  return time.slice(0, 5);
}

export function formatDuration(minutes: number): string {
  if (minutes % 60 !== 0) return `${minutes} minutes`;
  const hours = minutes / 60;
  return `${hours} ${hours === 1 ? 'hour' : 'hours'}`;
}
