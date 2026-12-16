const MAX_BODY_BYTES = 6 * 1024 * 1024;

export class PayloadTooLargeError extends Error {}

export async function readApiBody(request: Request): Promise<ArrayBuffer> {
  if (Number(request.headers.get('content-length')) > MAX_BODY_BYTES) throw new PayloadTooLargeError();
  const reader = request.body?.getReader();
  if (!reader) return new ArrayBuffer(0);
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BODY_BYTES) {
        await reader.cancel();
        throw new PayloadTooLargeError();
      }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const body = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) { body.set(chunk, offset); offset += chunk.byteLength; }
  return body.buffer;
}
