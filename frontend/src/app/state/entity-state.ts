export interface EntityState<T> {
  items: T[];
  loading: boolean;
  loaded: boolean;
  error: string | null;
}

export function initialEntityState<T>(): EntityState<T> {
  return { items: [], loading: false, loaded: false, error: null };
}

export function upsert<T extends { id: number }>(items: T[], item: T): T[] {
  const idx = items.findIndex((i) => i.id === item.id);
  if (idx === -1) {
    return [...items, item];
  }
  const copy = [...items];
  copy[idx] = item;
  return copy;
}
