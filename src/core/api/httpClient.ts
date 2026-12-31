import axios from 'axios'

import { appConfig } from '../config/appConfig'
import { tokenStorage } from '../storage/tokenStorage'

export const httpClient = axios.create({
  baseURL: appConfig.apiBaseUrl,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15_000,
})

httpClient.interceptors.request.use((config) => {
  const token = tokenStorage.get()

  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }

  return config
})

export const SESSION_EXPIRED_EVENT = 'prodify:session-expired'

httpClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const token = tokenStorage.get()
    // A 401 means the token is stale (expired, or the password changed). Ignore it when a
    // newer token has been stored since: a slow request must not sign the user out.
    if (
      error?.response?.status === 401 &&
      token &&
      error.config?.headers?.Authorization === `Bearer ${token}`
    ) {
      tokenStorage.clear()
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT))
    }

    return Promise.reject(error)
  },
)
