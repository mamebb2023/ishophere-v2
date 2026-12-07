// Supabase Edge Function: image-proxy
// Fetches an external image server-side so PDF receipts can include images
// from hosts that do not send CORS headers. Public, read-only, and hardened
// against use as a general-purpose proxy.
//
// Deploy with: supabase functions deploy image-proxy --no-verify-jwt

import { serve } from 'https://deno.land/std@0.224.0/http/server.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
}

const MAX_IMAGE_BYTES = 5_000_000
const FETCH_TIMEOUT_MS = 10_000

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

/** Block loopback, private, link-local, and metadata addresses. */
function isPrivateHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '')
  if (host === 'localhost' || host.endsWith('.localhost')) return true
  if (host === '0.0.0.0' || host === '::') return true
  if (host === '::1' || host === '::ffff:127.0.0.1') return true
  if (host.endsWith('.local') || host.endsWith('.internal')) return true

  const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/)
  if (ipv4) {
    const [a, b] = [Number(ipv4[1]), Number(ipv4[2])]
    if (ipv4.slice(1).some((octet) => Number(octet) > 255)) return true
    if (a === 127 || a === 10 || a === 0 || (a === 169 && b === 254)) return true
    if (a === 192 && b === 168) return true
    if (a === 172 && b >= 16 && b <= 31) return true
    if (a === 100 && b >= 64 && b <= 127) return true
  }

  const ipv6Prefix = host.split(':')[0]
  if (/^f[c-d]/i.test(ipv6Prefix) || /^fe[89ab]/i.test(ipv6Prefix)) return true

  return false
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }
  if (req.method !== 'GET') {
    return json({ error: 'Method not allowed' }, 405)
  }

  const raw = new URL(req.url).searchParams.get('url')
  if (!raw) return json({ error: 'Missing image URL' }, 400)

  let target: URL
  try {
    target = new URL(raw)
  } catch {
    return json({ error: 'Invalid image URL' }, 400)
  }
  if (target.protocol !== 'http:' && target.protocol !== 'https:') {
    return json({ error: 'Only http(s) URLs are allowed' }, 400)
  }
  if (isPrivateHost(target.hostname)) {
    return json({ error: 'Host is not allowed' }, 400)
  }

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS)

  try {
    const upstream = await fetch(target, {
      signal: controller.signal,
      redirect: 'follow',
    })
    if (isPrivateHost(new URL(upstream.url).hostname)) {
      return json({ error: 'Redirected host is not allowed' }, 400)
    }
    if (!upstream.ok) {
      return json({ error: 'Could not fetch image' }, 502)
    }

    const contentType = upstream.headers.get('content-type') ?? ''
    if (!contentType.startsWith('image/')) {
      return json({ error: 'URL is not an image' }, 400)
    }

    const bytes = await upstream.arrayBuffer()
    if (bytes.byteLength > MAX_IMAGE_BYTES) {
      return json({ error: 'Image is too large' }, 413)
    }

    return new Response(bytes, {
      headers: {
        ...corsHeaders,
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=86400',
      },
    })
  } catch {
    return json({ error: 'Could not fetch image' }, 502)
  } finally {
    clearTimeout(timeout)
  }
})
