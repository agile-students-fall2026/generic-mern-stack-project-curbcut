import jwt from 'jsonwebtoken'

function getJwtSecret() {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is missing. Add it to the .env file.')
  }

  return process.env.JWT_SECRET
}

// Creates the token used by registration and login responses.
export function createAuthToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
    },
    getJwtSecret(),
    {
      expiresIn: '7d',
      issuer: 'curbcut',
    },
  )
}

// Verifies tokens for future protected routes.
export function verifyAuthToken(token) {
  return jwt.verify(token, getJwtSecret(), { issuer: 'curbcut' })
}
