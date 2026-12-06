import request from 'supertest'
import { createAuthToken } from '../../utils/authToken.js'

const token = createAuthToken({ id: 'test-user', email: 'test@example.com' })

export default function authenticatedPost(app, path) {
  return request(app).post(path).set('Authorization', `Bearer ${token}`)
}
