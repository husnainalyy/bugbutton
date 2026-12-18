export function saveRecipe(status) {
  if (status >= 500) return { saved: false };
  return { saved: true };
}
