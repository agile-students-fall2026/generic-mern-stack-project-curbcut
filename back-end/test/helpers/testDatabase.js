import { randomBytes } from 'node:crypto'
import mongoose from 'mongoose'
import { MongoMemoryServer } from 'mongodb-memory-server'

process.env.JWT_SECRET ??= randomBytes(32).toString('hex')

// The tests use their own empty database that only exists while npm test
// runs, so they never touch MongoDB Atlas. .mocharc.json loads this file.
let testDatabase

export const mochaHooks = {
  // Before all tests: start the test database and connect to it
  async beforeAll() {
    // The first run downloads MongoDB, which can take a minute
    this.timeout(120000)

    testDatabase = await MongoMemoryServer.create()
    await mongoose.connect(testDatabase.getUri())
  },

  // After all tests: disconnect and stop the test database
  async afterAll() {
    await mongoose.disconnect()
    await testDatabase.stop()
  },
}
