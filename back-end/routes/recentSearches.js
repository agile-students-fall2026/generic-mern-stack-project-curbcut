import express from 'express'
import { body, query, validationResult } from 'express-validator'
import RecentSearch from '../models/RecentSearch.js'

// Gillani's routes: GET /api/recent-searches and POST /api/recent-searches
const router = express.Router()

// Sends the recent searches of one browser tab, like
// GET /api/recent-searches?visitorId=a1b2c3
async function sendRecentSearches(request, response) {
  // Stop if checkVisitorId found a problem
  if (!validationResult(request).isEmpty()) {
    response.status(400).json({ error: 'Send a visitor id.' })
    return
  }

  const visitorId = request.query.visitorId
  const saved = await RecentSearch.findOne({ visitorId: visitorId })

  // A browser that never searched gets an empty list
  if (!saved) {
    response.json([])
    return
  }

  response.json(saved.searches)
}

// Adds a search to the top of one browser's list and sends back the new list.
// The front end sends something like { "visitorId": "a1b2c3", "search": "ramp" }
async function addRecentSearch(request, response) {
  // Stop if checkSearch found a problem
  if (!validationResult(request).isEmpty()) {
    response.status(400).json({ error: 'Send a visitor id and a search.' })
    return
  }

  const visitorId = request.body.visitorId
  const search = request.body.search
  const saved = await RecentSearch.findOne({ visitorId: visitorId })

  let oldSearches = []

  if (saved) {
    oldSearches = saved.searches
  }

  // Put the new search first, then the older ones without repeating it.
  // Keep only the 5 newest searches.
  const updatedSearches = [search]

  for (const oldSearch of oldSearches) {
    if (oldSearch !== search && updatedSearches.length < 5) {
      updatedSearches.push(oldSearch)
    }
  }

  // Update this browser's list, or save its first one
  if (saved) {
    saved.searches = updatedSearches
    await saved.save()
  } else {
    await RecentSearch.create({
      visitorId: visitorId,
      searches: updatedSearches,
    })
  }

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
