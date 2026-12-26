import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { requestStrategy } from '../pwa/policy.mjs'
const config = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'))

test('Vercel forwards all API paths to the deployed MetroFlex backend', () => {
  assert.deepEqual(config.rewrites[0], {
    source: '/api/:path*',
    destination: 'https://metroflex-api.vercel.app/:path*'
  })
})

test('admin deep links resolve without rewriting PWA assets', () => {
  for(const path of ['/admin', '/admin/']) {
    assert.equal(config.rewrites.find(r => r.source === path)?.destination, '/index.html')
  }
  assert.equal(config.rewrites.some(r => r.source === '/(.*)'), false)
})

test('private API responses remain network-only and non-cacheable', () => {
  const apiHeaders = config.headers.find(r => r.source === '/api/:path*').headers
  assert.equal(apiHeaders.find(h => h.key === 'Cache-Control').value, 'no-store')
  const origin = 'https://metroflex.example'
  for(const path of ['/api/stations', '/api/tickets/demo/qr', '/api/receipts/demo']) {
    assert.equal(requestStrategy(new Request(origin + path), origin, []), 'network-only')
  }
})
