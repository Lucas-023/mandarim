/** Texto ↔ gzip em base64, para o progresso caber num envio que sobrevive ao fechar do app (64 KB). */
const bytesParaB64 = (bytes) => {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
};
const b64ParaBytes = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));

async function passar(bytes, transformador) {
  const fluxo = new Blob([bytes]).stream().pipeThrough(transformador);
  return new Uint8Array(await new Response(fluxo).arrayBuffer());
}
export const podeCompactar = () => typeof CompressionStream !== 'undefined';
export const compactar = async (texto) => bytesParaB64(await passar(new TextEncoder().encode(texto), new CompressionStream('gzip')));
export async function descompactar(b64) {
  if (typeof DecompressionStream === 'undefined') throw new Error('este navegador é antigo demais para ler o progresso');
  return new TextDecoder().decode(await passar(b64ParaBytes(b64), new DecompressionStream('gzip')));
}
