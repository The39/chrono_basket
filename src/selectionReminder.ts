export function scheduleSelectionReminder(
  selectedCount: number,
  remind: () => void,
): () => void {
  if (selectedCount !== 4) return () => {};

  const timer = setTimeout(remind, 5000);
  return () => clearTimeout(timer);
}
