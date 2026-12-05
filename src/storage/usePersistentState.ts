import { useEffect, useState, type Dispatch, type SetStateAction } from 'react';
import { writeJson } from './storage';

/** useState that loads once from a loader and writes every change to localStorage. */
export function usePersistentState<T>(key: string, load: () => T): [T, Dispatch<SetStateAction<T>>] {
  const [value, setValue] = useState<T>(load);
  useEffect(() => {
    writeJson(key, value);
  }, [key, value]);
  return [value, setValue];
}
