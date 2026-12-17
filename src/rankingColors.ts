function lightness(value: number, first: number, last: number) {
  return first === last ? 22 : 22 + (63 * (value - first)) / (last - first);
}

export function benchLightness(score: number, first: number, last: number) {
  return lightness(score, first, last);
}

export function courtLightness(total: number, rows: { total: number }[]) {
  const times = rows.map((row) => row.total);
  return lightness(total, Math.max(...times), Math.min(...times));
}
