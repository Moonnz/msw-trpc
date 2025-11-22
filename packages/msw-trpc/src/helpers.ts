export const setCookieFactory =
  (responseHeaders: Headers) =>
  (
    name: string,
    value: string,
    options?: {
      maxAge?: number
      path?: string
      domain?: string
      secure?: boolean
      httpOnly?: boolean
      sameSite?: 'Strict' | 'Lax' | 'None'
    }
  ) => {
    let cookie = `${encodeURIComponent(name)}=${encodeURIComponent(value)}`
    if (options?.maxAge) cookie += `; Max-Age=${options.maxAge}`
    if (options?.path) cookie += `; Path=${options.path}`
    if (options?.domain) cookie += `; Domain=${options.domain}`
    if (options?.secure) cookie += `; Secure`
    if (options?.httpOnly) cookie += `; HttpOnly`
    if (options?.sameSite) cookie += `; SameSite=${options.sameSite}`
    responseHeaders.append('Set-Cookie', cookie)
  }

export const setHeaderFactory = (responseHeaders: Headers) => (name: string, value: string) => {
  responseHeaders.set(name, value)
}

export const extractCookies = (requestHeaders: Headers): Record<string, string> => {
  const cookieHeader = requestHeaders.get('cookie')
  if (!cookieHeader) return {}

  return cookieHeader
    .split(';')
    .map((c) => c.trim())
    .filter(Boolean)
    .reduce<Record<string, string>>((acc, pair) => {
      const [name, ...rest] = pair.split('=')
      const value = rest.join('=')
      try {
        acc[decodeURIComponent(name!.trim())] = decodeURIComponent(value.trim())
      } catch {
        acc[name!.trim()] = value.trim()
      }
      return acc
    }, {})
}
