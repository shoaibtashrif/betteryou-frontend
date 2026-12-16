/** Prefer a saved personal name; never invent a name from a role. */
export function greetingName(...names: (string | undefined)[]): string {
  for (const name of names) {
    const first = name?.trim().split(/\s+/).filter(part => !/^(sergeant|srgent|admin|administrator|owner|coach)$/i.test(part))[0];
    if (first) return first;
  }
  return '';
}
