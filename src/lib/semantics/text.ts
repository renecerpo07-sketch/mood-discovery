/** Lower-case, accent-free, punctuation-light text for matching labels. */
export function normText(s: string) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9&+\-/,. ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
