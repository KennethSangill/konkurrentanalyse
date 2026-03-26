export const unique = <T>(items: T[]): T[] => Array.from(new Set(items));

export const uniqueBy = <T>(items: T[], selector: (item: T) => string): T[] => {
  const seen = new Set<string>();
  return items.filter((item) => {
    const key = selector(item);
    if (seen.has(key)) {
      return false;
    }

    seen.add(key);
    return true;
  });
};

export const takeTop = <T>(items: T[], max: number): T[] => items.slice(0, max);

export const compact = (items: Array<string | null | undefined>): string[] =>
  items.map((item) => item?.trim() ?? "").filter(Boolean);

