export function benchLightness(score: number, first: number, last: number) {
  return first === last ? 20 : 20 + (60 * (score - first)) / (last - first);
}
