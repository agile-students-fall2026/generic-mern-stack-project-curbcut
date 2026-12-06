import { verifyAuthToken } from '../utils/authToken.js'

export default function requireAuth(request, response, next) {
  if (!process.env.JWT_SECRET) {
    return response.status(500).json({ error: 'Login is not configured.' })
  }

  const authorization = request.get('Authorization') || ''
  const match = /^Bearer ([^\s]+)$/i.exec(authorization)
  if (match) {
    try {
      request.user = verifyAuthToken(match[1])
    } catch {
      return response.status(401).json({ error: 'Log in to post an update.' })
    }
    return next()
  }

  return response.status(401).json({ error: 'Log in to post an update.' })
}
