export type ApiSuccessResponse<TData> = {
  success: true
  data: TData
}

export type ApiErrorResponse = {
  success: false
  message: string
  errors?: Record<string, string>
}

export type ApiResponse<TData> = ApiSuccessResponse<TData> | ApiErrorResponse
