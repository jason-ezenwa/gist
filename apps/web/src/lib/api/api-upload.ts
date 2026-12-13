import { ApiError } from './api-fetch'
import type { ApiErrorBody, UploadOptions } from './api.types'
import { API_BASE_URL } from './base-url'

function parseBody(text: string): unknown {
  try {
    return text ? JSON.parse(text) : undefined
  } catch {
    return undefined
  }
}

// apiFetch for an upload with progress, which fetch can't report. A network failure or abort rejects with a plain Error.
export function apiUpload<T>(path: string, body: FormData, { onProgress, onUploaded, signal }: UploadOptions = {}): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const request = new XMLHttpRequest()
    request.open('POST', `${API_BASE_URL}${path}`)
    request.withCredentials = true

    request.upload.addEventListener('progress', (event) => {
      if (event.lengthComputable) onProgress?.({ loaded: event.loaded, total: event.total })
    })

    request.upload.addEventListener('load', () => onUploaded?.())

    request.addEventListener('load', () => {
      const parsed = parseBody(request.responseText)

      if (request.status >= 200 && request.status < 300) {
        resolve(parsed as T)
        return
      }

      const errorBody = (parsed && typeof parsed === 'object' ? parsed : null) as ApiErrorBody | null
      reject(new ApiError(request.status, errorBody?.message ?? request.statusText, errorBody))
    })

    request.addEventListener('error', () => reject(new Error('The upload failed')))
    request.addEventListener('abort', () => reject(new DOMException('The upload was stopped', 'AbortError')))

    signal?.addEventListener('abort', () => request.abort(), { once: true })
    request.send(body)
  })
}
