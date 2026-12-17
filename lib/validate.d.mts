export const MAX_BYTES: number;
export const ALLOWED: { ext: string; mime: string }[];
export function extOf(name: string): string;
export function validateMeta(f: { name: string; size: number; type?: string }):
  | { ok: true; ext: string; mime: string }
  | { ok: false; error: string };
export function sniff(bytes: Uint8Array | ArrayBuffer): 'jpg' | 'png' | 'webp' | null;
