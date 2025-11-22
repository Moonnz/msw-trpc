<div align="center">
  <img src="assets/trpc-msw.png" style="height: 100px;"/>
  <h1>msw-trpc</h1>
  <a href="https://www.npmjs.com/package/msw-trpc"><img src="https://img.shields.io/npm/v/msw-trpc.svg?style=flat&color=brightgreen" target="_blank" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-black" /></a>
  <br />
  <hr />
</div>

## **[tPRC](https://trpc.io/) support for [MSW](https://mswjs.io/)**

- Create MSW handlers from your tRPC router.
- Get your tRPC typing into your MSW handlers.
- Augments MSW with utils for tRPC.
- Use it like you would use the tRPC client.
- Merged routers supported !
- Use `msw` v2

## Motivation

As someone who loves MSW and was already using it I wanted to keep using it instead of mocking tRPC. While it is possible to simply write the Rest handlers it felt like it would be great not to lose the full power of tRPC types in the tests.

## Usage

**1. Install `msw-trpc`.**

```bash
npm i msw-trpc --save-dev
```

**2. build your trpcMsw with createTRPCMsw.**

```typescript
import { createTRPCMsw } from 'msw-trpc'
import type { AppRouter } from 'path/to/your/router'

export const trpcMsw = createTRPCMsw<AppRouter>() /* 👈 */
```

**3. Start using it.**

```typescript
const server = setupServer(
  trpcMsw.userById.query(() => ({ id: '1', name: 'Uncle bob' })),
  trpcMsw.createUser.mutation((name) => ({ id: '2', name }))
)
```

You can find examples of how to use it in the [test-react](./packages/test-react/package.json) package or in the [test-node](./packages/test-node/package.json) package.

## How it works

`createTRPCMsw` returns a Proxy that infers types from your AppRouter

```typescript
// all queries will expose a query function that accepts a MSW handler
trpcMsw.myQuery.query(() => {})

// all mutations will expose a mutation function that accepts a MSW handler
trpcMsw.myMutation.mutation(() => {})
```

## Handler Context

Handlers receive a context object with the following properties:

- `input`: The typed input for the procedure
- `setCookie(name, value, options?)`: Set a cookie in the response
- `setHeader(name, value)`: Set a custom header in the response
- `cookies`: The cookies received on the request as an object `{ [name]: value }` (decoded)

### Setting Cookies

```typescript
server.use(
  trpcMsw.login.mutation((ctx) => {
    // Set a cookie with options
    ctx.setCookie('sessionId', 'abc123', {
      httpOnly: true,
      secure: true,
      maxAge: 3600, // 1 hour
      path: '/',
      sameSite: 'Strict',
    })

    return { success: true, username: ctx.input.username }
  })
)
```

### Setting Headers

```typescript
server.use(
  trpcMsw.getData.query((ctx) => {
    // Set custom headers
    ctx.setHeader('X-Request-Id', '12345')
    ctx.setHeader('X-Custom-Header', 'value')

    return { data: 'some data' }
  })
)
```

### Accessing received cookies

```typescript
server.use(
  trpcMsw.profile.query((ctx) => {
    // Read a cookie sent by the client
    const sessionId = ctx.cookies['sessionId']

    return { userId: sessionId ? 'user-from-session' : 'anon' }
  })
)
```

### Combining Both

```typescript
server.use(
  trpcMsw.createUser.mutation((ctx) => {
    ctx.setCookie('userId', 'user-123')
    ctx.setHeader('X-User-Created', 'true')

    return { id: '2', name: ctx.input }
  })
)
```

## Config

You need to pass a `httpLink` to the `createTRPCMsw` function like you would do with the tRPC client.

You can pass an optional transformer like `superjson` to the `createTRPCMsw` function.

```typescript
interface TRPCMswConfig {
  links: Link[]
  transformer?: TRPCCombinedDataTransformer
}
```

## Requirements

Peer dependencies:

- [`tRPC`](https://github.com/trpc/trpc) server v11 (`@trpc/server@next`) must be installed.
- [`msw`](https://github.com/mswjs/msw) (`msw`) must be installed.

Please note:

- Batch is not yet supported

## Development

### Using a local version with pnpm patch

If you need to test local modifications in another project, see:
- **[PNPM_PATCH_GUIDE.md](./PNPM_PATCH_GUIDE.md)** - Complete guide for using pnpm patch
- **[TROUBLESHOOTING_PATCH.md](./TROUBLESHOOTING_PATCH.md)** - Solutions for common patch issues

Quick start:
```bash
# Clean any existing patch in your project
./clean-patch.sh ~/path/to/your/project

# Create a new patch with your local changes
./create-patch.sh ~/path/to/your/project
```
