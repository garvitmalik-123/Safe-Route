import { useEffect, useState } from 'react'

export function useLocalStorageState(key, initial) {
  const [value, setValue] = useState(() => {
    try {
      const raw = window.localStorage.getItem(key)
      return raw ? JSON.parse(raw) : initial
    } catch {
      return initial
    }
  })

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value))
    } catch {
      // storage unavailable — fail silently, app still works in-memory
    }
  }, [key, value])

  return [value, setValue]
}
