import { readApiBody, PayloadTooLargeError } from '@/lib/proxyBody';
import { NextRequest } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest): Promise<Response> {
  const backendUrl = (process.env.BACKEND_INTERNAL_URL || 'http://localhost:4000')
    .replace(/\/$/, '');

  try {
    const upstream = await fetch(`${backendUrl}/api/v1/chat`, {
      method: request.method,
      headers: {
        'Content-Type': request.headers.get('content-type') || 'application/json',
        Authorization: request.headers.get('authorization') || '',
        ...(request.headers.get('origin') ? { Origin: request.headers.get('origin')! } : {}),
      },
      body: request.method === 'OPTIONS' ? undefined : await readApiBody(request),
      cache: 'no-store',
      // Keep this stream independent from Next's inbound request lifecycle. The
      // generic rewrite proxy was cancelling long NVIDIA reasoning responses.
      signal: AbortSignal.timeout(300_000),
    });

    const headers = new Headers();
    for (const name of [
      'access-control-allow-origin', 'access-control-allow-methods', 'access-control-allow-headers', 'access-control-max-age', 'access-control-expose-headers', 'vary',
      'content-type',
      'cache-control',
      'x-accel-buffering',
      'x-model-used',
      'x-ai-provider',
      'retry-after',
    ]) {
      const value = upstream.headers.get(name);
      if (value) headers.set(name, value);
    }
    return new Response(upstream.body, {
      status: upstream.status,
      headers,
    });
  } catch (error) {
    if (error instanceof PayloadTooLargeError) return Response.json({ error: 'Request body is too large' }, { status: 413 });
    console.error('Chat backend connection failed:', error);
    return Response.json(
      { error: 'The coach service is temporarily unreachable. Please try again.' },
      { status: 502 },
    );
  }
}

export const OPTIONS = POST;
