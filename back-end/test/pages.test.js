import fs from 'fs'
import path from 'path'
import { expect } from 'chai'
import request from 'supertest'
import app from '../app.js'

// Gillani's tests for sending the website's pages (#246).
// On the server, page addresses like /browse get the website's main page.

// Where "npm run build" puts the finished website. import.meta.dirname is
// the folder this file is in (back-end/test).
const websiteFolder = path.join(import.meta.dirname, '../../front-end/dist')
const mainPage = path.join(websiteFolder, 'index.html')

// What the tests made, so they delete only those afterwards
let madeFolder = false
let madeMainPage = false

// The main page's contents, to check the server sends exactly this page
let mainPageText = ''

describe('The website pages', function () {
  // The tests need a main page. Make a tiny pretend one if there is no build.
  before(function () {
    if (!fs.existsSync(websiteFolder)) {
      fs.mkdirSync(websiteFolder)
      madeFolder = true
    }

    if (!fs.existsSync(mainPage)) {
      fs.writeFileSync(mainPage, '<p>CurbCut test page</p>')
      madeMainPage = true
    }

    mainPageText = fs.readFileSync(mainPage, 'utf-8')
  })

  // Delete only what the tests made, so other files in dist are kept
  after(function () {
    if (madeMainPage) {
      fs.rmSync(mainPage)
    }

    // rmdirSync only removes an empty folder
    if (madeFolder) {
      fs.rmdirSync(websiteFolder)
    }
  })

  it('sends the main page for /browse', async function () {
    const response = await request(app).get('/browse')

    expect(response.status).to.equal(200)
    expect(response.headers['content-type']).to.include('text/html')
    expect(response.text).to.equal(mainPageText)
  })

  it('sends the main page for a report page', async function () {
    const response = await request(app).get('/reports/report-1')

    expect(response.status).to.equal(200)
    expect(response.headers['content-type']).to.include('text/html')
    expect(response.text).to.equal(mainPageText)
  })

  it('still answers 404 for an /api address that does not exist', async function () {
    const response = await request(app).get('/api/does-not-exist')

    expect(response.status).to.equal(404)
    expect(response.body.error).to.equal('This address does not exist.')
  })
})
