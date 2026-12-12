import path from 'path'
import express from 'express'

// Each teammate's routes are in their own file in the routes folder
import locationsRouter from './routes/locations.js'
import searchRouter from './routes/search.js'
import recentSearchesRouter from './routes/recentSearches.js'
import reportsRouter from './routes/reports.js'
import buildingsRouter from './routes/buildings.js'
import reportDetailsRouter from './routes/reportDetails.js'
import browseRouter from './routes/browse.js'
import aboutRouter from './routes/about.js'
import authRouter from './routes/auth.js'

// The CurbCut back end. server.js starts it, and the tests use it directly.
const app = express()

// Lets our routes read JSON that the front end sends, like a new report
app.use(express.json())

// Files in the public folder, like uploaded photos, are sent as they are
app.use(express.static('public'))

// A quick check that the back end is running
app.get('/api', function (request, response) {
  response.json({ message: 'CurbCut back end is running' })
})

// Gillani
app.use('/api/locations', locationsRouter)
app.use('/api/search', searchRouter)
app.use('/api/recent-searches', recentSearchesRouter)

// Abdullah
app.use('/api/reports', reportsRouter)

// Hoang
app.use('/api/buildings', buildingsRouter)
app.use('/api/reports', reportDetailsRouter)

// Huzaifa
app.use('/api/browse', browseRouter)
app.use('/api/about', aboutRouter)
app.use('/api/auth', authRouter)

// Any other /api address does not exist
app.use('/api', function (request, response) {
  response.status(404).json({ error: 'This address does not exist.' })
})

// The finished website, made by "npm run build" in the front-end folder.
// import.meta.dirname is the folder this file is in (back-end), so this
// works no matter which folder CurbCut is started from.
const websiteFolder = path.join(import.meta.dirname, '../front-end/dist')
const mainPage = path.join(websiteFolder, 'index.html')

// Send the website's files, like its pictures and scripts
app.use(express.static(websiteFolder))

// Any other address, like /browse, gets the website's main page,
// and React shows the right screen
app.get('/{*page}', function (request, response) {
  response.sendFile(mainPage)
})

function handleError(error, request, response, next) {
  let status = 500

  if (error.status) {
    status = error.status
  }

  // Print our own mistakes in the terminal, so we can fix them
  if (status === 500) {
    console.error(error)
  }

  response.status(status).json({ error: 'Something went wrong.' })
}

app.use(handleError)

export default app
