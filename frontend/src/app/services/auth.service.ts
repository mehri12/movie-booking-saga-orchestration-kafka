
import { Injectable } from '@angular/core';
import { keycloak } from '../config/keycloak.config';

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  async init(): Promise<boolean> {
    return await keycloak.init({
      onLoad: 'check-sso',
      pkceMethod: 'S256',
      checkLoginIframe: false
    });
  }

  login(): void {
    keycloak.login({
      redirectUri: window.location.origin
    });
  }

  logout(): void {
    keycloak.logout({
      redirectUri: window.location.origin
    });
  }

  isLoggedIn(): boolean {
    return keycloak.authenticated === true;
  }

  async getToken(): Promise<string | undefined> {
    if (!keycloak.authenticated) {
      return undefined;
    }

    await keycloak.updateToken(30);

    return keycloak.token;
  }

  getUsername(): string {
    return keycloak.tokenParsed?.['preferred_username'] ?? '';
  }

  getEmail(): string {
    return keycloak.tokenParsed?.['email'] ?? '';
  }

  getUserRoles(): string[] {
    return keycloak.realmAccess?.roles ?? [];
  }

  hasRole(role: string): boolean {
    return this.getUserRoles().includes(role);
  }
}
