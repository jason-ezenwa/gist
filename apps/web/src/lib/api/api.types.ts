export type ApiErrorBody = { message?: string; code?: string } & Record<string, unknown>

export type UploadProgress = { loaded: number; total: number }

export type UploadOptions = {
  // While the body is sent. Once it is all sent, the server is still working on it.
  onProgress?: (progress: UploadProgress) => void
  onUploaded?: () => void
  signal?: AbortSignal
}
