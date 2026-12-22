// Small text helpers shared by the feedback and the choice of next step.
export const text = (value) => (typeof value === "string" ? value.trim() : "");

// Evidence checks: nothing shown to the child may be invented. Matching forgives only
// whitespace, letter case and curly-versus-straight quote marks; spelling is never "fixed".
export const normalise = (value) =>
  text(value)
    .replace(/[‘’‚′]/g, "'")
    .replace(/[“”„″]/g, '"')
    .replace(/\s+/g, " ")
    .toLowerCase();
export const wordsOf = (value) =>
  normalise(value)
    .replace(/[^\p{L}\p{N}'\- ]/gu, " ")
    .split(" ")
    .map((w) => w.replace(/^['-]+|['-]+$/g, ""))
    .filter(Boolean);
