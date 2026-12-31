const authTokenKey = 'prodify.auth.accessToken'

export const tokenStorage = {
  get(): string | null {
    return window.localStorage.getItem(authTokenKey)
  },

  set(token: string): void {
    window.localStorage.setItem(authTokenKey, token)
  },

  clear(): void {
    window.localStorage.removeItem(authTokenKey)
  },
}
