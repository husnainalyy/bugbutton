export function check(mod) {
  if (mod.saveRecipe(500).saved !== false) {
    throw new Error("A 500 from save was treated as saved.");
  }
  if (mod.saveRecipe(201).saved !== true) {
    throw new Error("A 201 from save was treated as a failure.");
  }
}
