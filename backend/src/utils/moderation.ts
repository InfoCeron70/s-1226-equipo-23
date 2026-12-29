const BLOCKED_TERMS = [
  "idiota",
  "estupido",
  "estúpido",
  "imbecil",
  "imbécil",
  "mierda",
  "malparido",
  "gonorrea",
  "puta",
  "pendejo",
];

export function hasInappropriateLanguage(text: string): boolean {
  const normalized = text.toLowerCase();
  return BLOCKED_TERMS.some((term) => {
    const regex = new RegExp(`\\b${term}\\b`, "i");
    return regex.test(normalized);
  });
}
