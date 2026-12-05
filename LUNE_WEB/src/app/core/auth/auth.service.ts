import { HttpClient } from '@angular/common/http';
import { Service, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import type { AuthResponse, LoginRequest } from '@core/api/api.types';

export type StaffRole = 'Host' | 'Manager';

export interface StaffUser {
  id: string;
  name: string;
  email: string;
  role: StaffRole;
  expiresAt: number;
}

const TOKEN_KEY = 'lune.token';

@Service()
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly token = signal(localStorage.getItem(TOKEN_KEY));

  readonly user = computed(() => {
    const token = this.token();
    return token ? decodeToken(token) : null;
  });
  readonly isLoggedIn = computed(() => {
    const user = this.user();
    return user !== null && user.expiresAt > Date.now();
  });
  readonly isManager = computed(() => this.isLoggedIn() && this.user()?.role === 'Manager');

  accessToken(): string | null {
    return this.isLoggedIn() ? this.token() : null;
  }

  async login(req: LoginRequest): Promise<void> {
    const res = await firstValueFrom(this.http.post<AuthResponse>('/api/auth/login', req));
    localStorage.setItem(TOKEN_KEY, res.accessToken);
    this.token.set(res.accessToken);
  }

  logout(): void {
    localStorage.removeItem(TOKEN_KEY);
    this.token.set(null);
    void this.router.navigate(['/staff/login']);
  }
}

interface JwtPayload {
  sub: string;
  name: string;
  email: string;
  role: StaffRole;
  exp: number;
}

function decodeToken(token: string): StaffUser | null {
  try {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    const payload = JSON.parse(new TextDecoder().decode(bytes)) as JwtPayload;
    return {
      id: payload.sub,
      name: payload.name,
      email: payload.email,
      role: payload.role,
      expiresAt: payload.exp * 1000,
    };
  } catch {
    return null;
  }
}
