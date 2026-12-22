// Interpreta textos como "4 y 5 años", "3, 4 y 5 años" o "3 a 8 años" como lista de edades.
export function edades(range: string | null | undefined): number[] {
  if (!range) return [];
  const nums = (range.match(/\d+/g) ?? []).map(Number).filter((n) => n >= 0 && n < 30);
  if (nums.length === 2 && /\ba\b|-/.test(range)) {
    const [a, b] = nums;
    return Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
  }
  return nums;
}
export function sirveParaEdad(range: string | null | undefined, edad: number): boolean {
  const list = edades(range);
  return list.length === 0 ? true : list.includes(edad);
}
export const EDADES = [3, 4, 5, 6, 7, 8];
