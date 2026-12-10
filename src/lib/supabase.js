
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

if (!supabaseUrl || !supabaseKey) {
  throw new Error(
    'Missing Supabase environment variables. Check your .env file.'
  )
}

const fetchWithTimeout = async (url, options = {}) => {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 30000)

  const originalSignal = options.signal

  const abortOriginal = () => controller.abort()

  if (originalSignal) {
    if (originalSignal.aborted) {
      controller.abort()
    } else {
      originalSignal.addEventListener('abort', abortOriginal, {
        once: true
      })
    }
  }

  const method = options.method || 'GET'
  const requestUrl = String(url)

  console.log(`[Supabase] Started: ${method} ${requestUrl}`)

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal
    })

    console.log(
      `[Supabase] Finished: ${method} ${requestUrl}`,
      response.status
    )

    return response
  } catch (error) {
    console.error(
      `[Supabase] Failed: ${method} ${requestUrl}`,
      error
    )

    if (controller.signal.aborted && !originalSignal?.aborted) {
      throw new Error(
        'Supabase request timed out after 30 seconds. Check your connection and Supabase settings.'
      )
    }

    throw error
  } finally {
    clearTimeout(timeout)

    originalSignal?.removeEventListener('abort', abortOriginal)
  }
}

export const supabase = createClient(
  supabaseUrl,
  supabaseKey,
  {
    global: {
      fetch: fetchWithTimeout
    }
  }
)
