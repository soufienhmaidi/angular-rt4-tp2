export interface LoginCredentials {
  email: string;
  password: string;
}
export interface LoginResponse {
  id: string;
  ttl: number;
  created: string;
  userId?: number;
}
export interface Session {
  token: string;
  email: string;
  expiresAt: number;
}
export const SESSION_KEY = 'cvtech.session';
