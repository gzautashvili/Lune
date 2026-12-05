import { httpResource } from '@angular/common/http';
import { Service, computed } from '@angular/core';
import type { SettingsResponse } from '@core/api/api.types';

/**
 * The restaurant's public info and booking policy (`GET /api/restaurant`), loaded once and shared
 * by the guest header, footer and pages. The rules themselves live in the API; this only shows them.
 */
@Service()
export class RestaurantService {
  readonly settings = httpResource<SettingsResponse>(() => '/api/restaurant');

  /** Opening hours in UTC, e.g. "12:00 – 23:00". */
  readonly openingHours = computed(() => {
    const settings = this.settings.value();
    return settings ? `${hhmm(settings.opensAt)} – ${hhmm(settings.closesAt)}` : null;
  });

  /** The address split into street and city lines ("14 Kote Afkhazi Street" / "Tbilisi 0105, Georgia"). */
  readonly addressLines = computed(() => {
    const address = this.settings.value()?.address;
    if (!address) return null;
    const comma = address.indexOf(', ');
    return comma === -1
      ? { street: address, city: '' }
      : { street: address.slice(0, comma), city: address.slice(comma + 2) };
  });

  /** The phone number grouped for reading ("+995 32 200 11 22"). */
  readonly displayPhone = computed(() => {
    const phone = this.settings.value()?.phone;
    if (!phone) return null;
    const georgian = /^\+995(\d{2})(\d{3})(\d{2})(\d{2})$/.exec(phone);
    return georgian ? `+995 ${georgian.slice(1).join(' ')}` : phone;
  });
}

/** "12:00:00" → "12:00". */
function hhmm(time: string): string {
  return time.slice(0, 5);
}
