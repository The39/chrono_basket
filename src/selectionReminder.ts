export function scheduleSelectionReminder(remind: () => void): () => void {
  let timer: ReturnType<typeof setTimeout>;
  const repeat = () => {
    remind();
    timer = setTimeout(repeat, 3000);
  };
  timer = setTimeout(repeat, 4000);
  return () => clearTimeout(timer);
}
