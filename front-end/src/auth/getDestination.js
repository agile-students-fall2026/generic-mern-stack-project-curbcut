// Only return to screens that can start authentication.
export default function getDestination(from) {
  if (typeof from !== 'string' || /[\s\\]/.test(from)) {
    return '/account'
  }

  const path = from.split(/[?#]/, 1)[0]

  if (path === '/report' || /^\/reports\/[a-zA-Z0-9_-]+$/.test(path)) {
    return from
  }

  return '/account'
}
