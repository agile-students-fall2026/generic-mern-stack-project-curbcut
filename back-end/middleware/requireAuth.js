import { verifyAuthToken } from '../utils/authToken.js'

export default function requireAuth(request, response, next) {
  const authorization = request.get('authorization')
  const match = authorization?.match(/^Bearer\s+(\S+)$/i)

  if (!match) {
    return response.status(401).json({ error: 'Authentication required.' })
  }

  try {
    request.user = verifyAuthToken(match[1])
    return next()
  } catch {
    return response.status(401).json({ error: 'Authentication required.' })
  }
}
