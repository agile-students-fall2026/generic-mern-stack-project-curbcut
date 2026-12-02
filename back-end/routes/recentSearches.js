import express from 'express'
import { body, query, validationResult } from 'express-validator'

// Gillani's routes: GET /api/recent-searches and POST /api/recent-searches
const router = express.Router()

// Each browser's recent searches, newest first, kept apart by a visitor id
// that the browser makes up, like 'a1b2c3' -> ['ramp', 'elevator'].
// A Map is a list of pairs: get(id) reads a list and set(id, list) saves one.
// They are only kept while the back end is running, so they are cleared
// when it restarts. In Sprint 3 they will be saved in the database.
const searchesByVisitor = new Map()

// Sends the recent searches of one browser, like
// GET /api/recent-searches?visitorId=a1b2c3
function sendRecentSearches(request, response) {
  // Stop if checkVisitorId found a problem
  if (!validationResult(request).isEmpty()) {
    response.status(400).json({ error: 'Send a visitor id.' })
    return
  }

  const visitorId = request.query.visitorId

  // A browser that never searched gets an empty list
  let searches = searchesByVisitor.get(visitorId)

  if (!searches) {
    searches = []
  }

  response.json(searches)
}

// Adds a search to the top of one browser's list and sends back the new list.
// The front end sends something like { "visitorId": "a1b2c3", "search": "ramp" }
function addRecentSearch(request, response) {
  // Stop if checkSearch found a problem
  if (!validationResult(request).isEmpty()) {
    response.status(400).json({ error: 'Send a visitor id and a search.' })
    return
  }

  const visitorId = request.body.visitorId
  const search = request.body.search

  let oldSearches = searchesByVisitor.get(visitorId)

  if (!oldSearches) {
    oldSearches = []
  }

  // Put the new search first, then the older ones without repeating it.
  // Keep only the 5 newest searches.
  const updatedSearches = [search]

  for (const oldSearch of oldSearches) {
    if (oldSearch !== search && updatedSearches.length < 5) {
      updatedSearches.push(oldSearch)
    }
  }

  searchesByVisitor.set(visitorId, updatedSearches)

  response.status(201).json(updatedSearches)
}

// express-validator checks: the visitor id and the search must be text that
// is not empty. trim() also removes the spaces around the search.
const checkVisitorId = [query('visitorId').isString().notEmpty()]

const checkSearch = [
  body('visitorId').isString().notEmpty(),
  body('search').isString().trim().notEmpty(),
]

// GET /api/recent-searches: check the visitor id, then send the list
router.get('/', checkVisitorId, sendRecentSearches)

// POST /api/recent-searches: check the search, then save it
router.post('/', checkSearch, addRecentSearch)

export default router
