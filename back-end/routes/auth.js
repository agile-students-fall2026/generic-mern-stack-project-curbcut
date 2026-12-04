import express from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { body, validationResult } from 'express-validator'
import User from '../models/User.js'

const router = express.Router()

// Creates a new account, hashes the password, and returns a login token.
async function register(request, response, next) {
  const result = validationResult(request)

  // Send field-specific validation errors instead of saving bad data.
  if (!result.isEmpty()) {
    const errors = {}

    for (const error of result.array()) {
      if (!errors[error.path]) {
        errors[error.path] = error.msg
      }
    }

    return response.status(400).json({ errors })
  }

  // Store every email the same way so duplicate checks are reliable.
  const email = request.body.email.trim().toLowerCase()
  const password = request.body.password

  try {
    const existingUser = await User.findOne({ email })

    if (existingUser) {
      return response.status(409).json({
        errors: { email: 'An account with this email already exists.' },
      })
    }

    // Never save or send the original password.
    const passwordHash = await bcrypt.hash(password, 12)
    const user = await User.create({ email, passwordHash })
    const token = jwt.sign(
      { sub: user.id, email: user.email },
      process.env.JWT_SECRET || 'curbcut-development-secret',
      { expiresIn: '7d' },
    )

    return response.status(201).json({
      token,
      user: { id: user.id, email: user.email },
    })
  } catch (error) {
    // Handle the race where two requests register the same email together.
    if (error?.code === 11000) {
      return response.status(409).json({
        errors: { email: 'An account with this email already exists.' },
      })
    }

    return next(error)
  }
}

// Logs in an existing account and returns the same JWT shape as registration.
async function login(request, response, next) {
  const result = validationResult(request)

  // For login, any missing or malformed credentials use one safe message.
  if (!result.isEmpty()) {
    return response.status(401).json({
      error: 'Email or password is incorrect',
    })
  }

  const email = request.body.email.trim().toLowerCase()
  const password = request.body.password

  try {
    const user = await User.findOne({ email }).select('+passwordHash')

    if (!user) {
      return response.status(401).json({
        error: 'Email or password is incorrect',
      })
    }

    const passwordMatches = await bcrypt.compare(password, user.passwordHash)

    if (!passwordMatches) {
      return response.status(401).json({
        error: 'Email or password is incorrect',
      })
    }

    const token = jwt.sign(
      { sub: user.id, email: user.email },
      process.env.JWT_SECRET || 'curbcut-development-secret',
      { expiresIn: '7d' },
    )

    return response.json({
      token,
      user: { id: user.id, email: user.email },
    })
  } catch (error) {
    return next(error)
  }
}

// express-validator checks and removes surrounding whitespace before saving.
const checkRegistration = [
  body('email')
    .isString()
    .withMessage('Enter a valid email.')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('Enter a valid email.')
    .bail()
    .isEmail()
    .withMessage('Enter a valid email.'),
  body('password')
    .isString()
    .withMessage('Password must be at least 8 characters.')
    .bail()
    .notEmpty()
    .withMessage('Password must be at least 8 characters.')
    .bail()
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters.'),
]

const checkLogin = [
  body('email').isString().trim().notEmpty().isEmail(),
  body('password').isString().notEmpty(),
]

router.post('/register', checkRegistration, register)
router.post('/login', checkLogin, login)

export default router
