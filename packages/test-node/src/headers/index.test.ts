import { createTRPCClient } from '@trpc/client'
import { setupServer } from 'msw/node'
import { describe, test, beforeAll, afterAll, expect, afterEach } from 'vitest'

import { links } from '../basic/links.js'
import { AppRouter } from '../routers.js'
import { createTRPCMsw } from '../../../msw-trpc/src/index.js'
import { httpLink } from '../../../msw-trpc/src/links.js'

const mswLinks = [
  httpLink({
    url: 'http://localhost:3000/trpc',
    headers() {
      return {
        'content-type': 'application/json',
      }
    },
  }),
]

describe('headers and cookies', () => {
  const mswTrpc = createTRPCMsw<AppRouter>({ links: mswLinks })
  const trpc = createTRPCClient<AppRouter>({ links })
  const server = setupServer()

  beforeAll(() => server.listen())
  afterEach(() => server.resetHandlers())
  afterAll(() => server.close())

  test('should be able to set cookies in handler', async () => {
    server.use(
      mswTrpc.userById.query((ctx) => {
        ctx.setCookie('sessionId', 'abc123', {
          httpOnly: true,
          secure: true,
          maxAge: 3600,
          path: '/',
          sameSite: 'Strict',
        })
        return { id: '1', name: 'Malo' }
      })
    )

    const interceptedPromise = new Promise<Response>((resolve) => {
      server.events.on('response:mocked', ({ response }) => {
        resolve(response)
      })
    })

    const user = await trpc.userById.query('1')

    expect(user).toEqual({ id: '1', name: 'Malo' })

    const intercepted = await interceptedPromise
    const setCookieHeader = intercepted.headers.get('set-cookie')

    expect(setCookieHeader).toBeTruthy()
    expect(setCookieHeader).toContain('sessionId=abc123')
    expect(setCookieHeader).toContain('Max-Age=3600')
    expect(setCookieHeader).toContain('Path=/')
    expect(setCookieHeader).toContain('HttpOnly')
    expect(setCookieHeader).toContain('Secure')
    expect(setCookieHeader).toContain('SameSite=Strict')
  })

  test('should be able to set custom headers in handler', async () => {
    server.use(
      mswTrpc.createUser.mutation((ctx) => {
        ctx.setHeader('X-Custom-Header', 'custom-value')
        ctx.setHeader('X-Request-Id', '12345')
        return { id: '2', name: ctx.input }
      })
    )

    const interceptedPromise = new Promise<Response>((resolve) => {
      server.events.on('response:mocked', ({ response }) => {
        resolve(response)
      })
    })

    const user = await trpc.createUser.mutate('Robert')

    expect(user).toEqual({ id: '2', name: 'Robert' })

    const intercepted = await interceptedPromise

    expect(intercepted.headers.get('X-Custom-Header')).toBe('custom-value')
    expect(intercepted.headers.get('X-Request-Id')).toBe('12345')
  })

  test('should be able to set both cookies and headers', async () => {
    server.use(
      mswTrpc.createUser.mutation((ctx) => {
        ctx.setCookie('userId', 'user-123')
        ctx.setHeader('X-User-Created', 'true')
        return { id: '2', name: ctx.input }
      })
    )

    const interceptedPromise = new Promise<Response>((resolve) => {
      server.events.on('response:mocked', ({ response }) => {
        resolve(response)
      })
    })

    const user = await trpc.createUser.mutate('Alice')

    expect(user).toEqual({ id: '2', name: 'Alice' })

    const intercepted = await interceptedPromise

    expect(intercepted.headers.get('set-cookie')).toContain('userId=user-123')
    expect(intercepted.headers.get('X-User-Created')).toBe('true')
  })

  test('should be able to set multiple cookies', async () => {
    server.use(
      mswTrpc.userById.query((ctx) => {
        ctx.setCookie('sessionId', 'abc123')
        ctx.setCookie('userId', 'user-456')
        ctx.setCookie('theme', 'dark', { path: '/app' })
        return { id: '1', name: 'Malo' }
      })
    )

    const interceptedPromise = new Promise<Response>((resolve) => {
      server.events.on('response:mocked', ({ response }) => {
        resolve(response)
      })
    })

    await trpc.userById.query('1')

    const intercepted = await interceptedPromise
    const setCookieHeaders = intercepted.headers.getSetCookie()

    expect(setCookieHeaders).toHaveLength(3)
    expect(setCookieHeaders[0]).toContain('sessionId=abc123')
    expect(setCookieHeaders[1]).toContain('userId=user-456')
    expect(setCookieHeaders[2]).toContain('theme=dark')
    expect(setCookieHeaders[2]).toContain('Path=/app')
  })
})
