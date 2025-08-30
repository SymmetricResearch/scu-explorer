/**
 * Safely join URL segments, handling trailing/leading slashes
 * Prevents double slashes and malformed URLs
 */
export function joinUrl(base: string, ...paths: string[]): string {
  if (!base) return paths.filter(Boolean).join('/');
  
  let result = base.replace(/\/+$/, '');
  
  for (const path of paths) {
    if (!path) continue;
    const cleanPath = path.replace(/^\/+/, '');
    result = `${result}/${cleanPath}`;
  }
  
  return result;
}