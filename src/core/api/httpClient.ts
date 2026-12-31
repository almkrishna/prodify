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
    const status = error?.response?.status
    const url: string = error?.config?.url ?? ''
    const hadToken = Boolean(tokenStorage.get())

    // A 401 on a protected call means the token is stale (expired or password changed).
    if (status === 401 && hadToken && !url.includes('/auth/login')) {
      tokenStorage.clear()
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT))
    }

    return Promise.reject(error)
  },
)
