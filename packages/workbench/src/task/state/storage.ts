import { useEffect, useState } from "react";
import type { Dispatch, SetStateAction } from "react";
import type { Snapshot } from "../../../../contracts/src/network";
import { browserOnly } from "../../runtime";

const prefix = browserOnly ? "honeyagent.web.v1." : "honeyagent.v3.";

export function readStored<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(prefix + key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function saveTaskSnapshot(id: string, snapshot: Snapshot): boolean {
  try {
    localStorage.setItem(prefix + id + ".snapshot", JSON.stringify(snapshot));
    return true;
  } catch {
    window.dispatchEvent(new Event("task-storage-error"));
    return false;
  }
}

export function clearLegacyDeploymentStorage(id: string): void {
  for (const field of ["instances", "draft", "chosenTemplate", "showRecommendations", "logs", "deployment.rightView"])
    localStorage.removeItem(prefix + id + "." + field);
}

export function useStored<T>(
  key: string,
  initial: T,
  restore?: (value: T) => T,
  persist = true,
): [T, Dispatch<SetStateAction<T>>] {
  const [value, setValue] = useState<T>(() => {
    const saved = persist ? readStored(key, initial) : initial;
    return restore ? restore(saved) : saved;
  });
  useEffect(() => {
    if (!persist) return;
    try {
      localStorage.setItem(prefix + key, JSON.stringify(value));
    } catch {
      window.dispatchEvent(new Event("task-storage-error"));
    }
  }, [key, value, persist]);
  return [value, setValue];
}

export function deleteTaskStorage(id: string): void {
  Object.keys(localStorage)
    .filter((key) => key.startsWith(prefix + id + "."))
    .forEach((key) => localStorage.removeItem(key));
}
