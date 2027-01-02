/**
 * Codifica un texto UTF-8 (tildes, ñ, emojis) a Base64 URL-safe sin relleno "=".
 */
export function encodeCodeToUrlParam(code: string): string {
  const bytes = new TextEncoder().encode(code);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

/**
 * Decodifica un parámetro Base64 URL-safe a UTF-8 de forma segura.
 * Devuelve null si el parámetro está vacío o corrupto.
 */
export function decodeCodeFromUrlParam(param: string): string | null {
  try {
    const trimmed = param.trim();
    if (!trimmed) {
      return null;
    }

    let base64 = trimmed.replace(/-/g, '+').replace(/_/g, '/');
    const mod = base64.length % 4;
    if (mod === 1) {
      return null;
    }
    if (mod > 0) {
      base64 += '='.repeat(4 - mod);
    }

    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }

    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
}

/**
 * Construye la URL compartible del Estudio con el parámetro ?code=...
 */
export function buildShareUrl(code: string): string {
  const encoded = encodeCodeToUrlParam(code);
  if (typeof window === 'undefined') {
    return `?code=${encoded}`;
  }
  return `${window.location.origin}${window.location.pathname}?code=${encoded}`;
}
