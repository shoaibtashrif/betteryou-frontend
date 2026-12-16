import { readApiBody, PayloadTooLargeError } from '@/lib/proxyBody';
import { NextRequest } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface RouteContext {
  params: Promise<{ path: string[] }>;
}

async function proxyToBackend(request: NextRequest, context: RouteContext): Promise<Response> {
  const backendUrl = (process.env.BACKEND_INTERNAL_URL || 'http://localhost:4000')
    .replace(/\/$/, '');
  const { path } = await context.params;
  const encodedPath = path.map((part) => encodeURIComponent(part)).join('/');
  const targetUrl = `${backendUrl}/api/v1/${encodedPath}${request.nextUrl.search}`;
  const headers = new Headers();
  for (const name of ['stripe-signature', 'authorization', 'content-type', 'accept', 'origin', 'access-control-request-method', 'access-control-request-headers']) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }

  try {
    const hasBody = request.method !== 'GET' && request.method !== 'HEAD' && request.method !== 'OPTIONS';
    const upstream = await fetch(targetUrl, {
      method: request.method,
      headers,
      body: hasBody ? await readApiBody(request) : undefined,
      cache: 'no-store',
      // Do not bind the backend request to Next's inbound socket lifecycle.
      // Long SMTP/provider calls were being reset by the generic rewrite proxy.
      signal: AbortSignal.timeout(request.method === 'POST' && /^admin\/ai-providers\/[^/]+\/latency$/.test(encodedPath) ? 240_000 : 120_000),
    });
    const responseHeaders = new Headers();
    for (const name of [
      'access-control-allow-origin', 'access-control-allow-methods', 'access-control-allow-headers', 'access-control-max-age', 'access-control-expose-headers', 'vary',
      'content-type', 'cache-control', 'content-disposition', 'retry-after',
      'x-accel-buffering', 'x-model-used', 'x-ai-provider',
    ]) {
      const value = upstream.headers.get(name);
      if (value) responseHeaders.set(name, value);
    }
    return new Response(upstream.body, {
      status: upstream.status,
      headers: responseHeaders,
    });
  } catch (error) {
    if (error instanceof PayloadTooLargeError) return Response.json({ error: 'Request body is too large' }, { status: 413 });
    console.error(`Backend request failed for /api/v1/${encodedPath}:`, error);
    return Response.json(
      { error: 'The application service is temporarily unreachable. Please try again.' },
      { status: 502 },
    );
  }
}

export const GET = proxyToBackend;
export const POST = proxyToBackend;
export const PUT = proxyToBackend;
export const PATCH = proxyToBackend;
export const DELETE = proxyToBackend;

export const OPTIONS = proxyToBackend;
