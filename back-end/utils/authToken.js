import jwt from "jsonwebtoken";

const DEVELOPMENT_SECRET = "curbcut-development-secret";

// Creates the token used by registration and login responses.
export function createAuthToken(user) {
  const secret = process.env.JWT_SECRET || DEVELOPMENT_SECRET;

  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
    },
    secret,
    {
      expiresIn: "7d",
      issuer: "curbcut",
    },
  );
}

// Verifies tokens for future protected routes.
export function verifyAuthToken(token) {
  const secret = process.env.JWT_SECRET || DEVELOPMENT_SECRET;

  return jwt.verify(token, secret, { issuer: "curbcut" });
}
