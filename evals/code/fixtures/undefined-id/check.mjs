export function check(mod) {
  if (mod.selectedId(undefined) !== null) {
    throw new Error("An empty click still reads .id.");
  }
  if (mod.selectedId({ id: "recipe-12" }) !== "recipe-12") {
    throw new Error("A real click lost its id.");
  }
}
