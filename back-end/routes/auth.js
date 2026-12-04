import express from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { body, validationResult } from 'express-validator'
import User from '../models/User.js'

const router = express.Router()

async function register(request, response, next) {
  const result = validationResult(request)

  if (!result.isEmpty()) {
    const errors = {}

    for (const error of result.array()) {
      if (!errors[error.path]) {
        errors[error.path] = error.msg
      }
    }

    return response.status(400).json({ errors })
  }

  const email = request.body.email.trim().toLowerCase()
  const password = request.body.password

  try {
    const existingUser = await User.findOne({ email })

    if (existingUser) {
      return response.status(409).json({
        errors: { email: 'An account with this email already exists.' },
      })
    }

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
    if (error?.code === 11000) {
      return response.status(409).json({
        errors: { email: 'An account with this email already exists.' },
      })
    }

    return next(error)
  }
}

const checkRegistration = [
  body('email')
    .isString()
    .withMessage('Enter a valid email.')
    .trim()
    .isEmail()
    .withMessage('Enter a valid email.'),
  body('password')
    .isString()
    .withMessage('Password must be at least 8 characters.')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters.'),
]

router.post('/register', checkRegistration, register)

export default router
