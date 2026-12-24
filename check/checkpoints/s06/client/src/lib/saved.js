// Your saved list. Every function hands back a new list and leaves the old one alone.
export function addSaved(saved, item) {
  if (saved.some((entry) => entry.id === item.id)) {
    return saved;
  }
  return [...saved, item];
}

// S05: something here is wrong on one case
export function removeSaved(saved, id) {
  const index = saved.findIndex((item) => item.id === id);
  if (index === -1) {
    return saved;
  }
  return [...saved.slice(0, index), ...saved.slice(index + 1)];
}
