export const AUTH_TOKEN_KEY = 'prodify.auth.accessToken'

export const tokenStorage = {
  get(): string | null {
    return window.localStorage.getItem(AUTH_TOKEN_KEY)
  },

  set(token: string): void {
    window.localStorage.setItem(AUTH_TOKEN_KEY, token)
  },

  clear(): void {
    window.localStorage.removeItem(AUTH_TOKEN_KEY)
  },
}
