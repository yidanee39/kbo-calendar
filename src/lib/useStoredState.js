import { useEffect, useState } from "react";

// useState that remembers its value in localStorage (ignored if storage is unavailable)
export function useStoredState(key, initial, isValid = () => true) {
  const [value, setValue] = useState(() => {
    try {
      const saved = localStorage.getItem(key);
      return saved !== null && isValid(saved) ? saved : initial;
    } catch {
      return initial;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, value);
    } catch {
      /* storage blocked: keep in memory only */
    }
  }, [key, value]);

  return [value, setValue];
}
