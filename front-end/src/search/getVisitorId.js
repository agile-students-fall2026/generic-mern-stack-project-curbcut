// A random id for this browser tab, so the back end keeps its recent searches
// apart from everyone else's. sessionStorage keeps it after a refresh and
// deletes it when the tab is closed.
function getVisitorId() {
  let visitorId = sessionStorage.getItem('curbcutVisitorId')

  if (!visitorId) {
    visitorId = crypto.randomUUID()
    sessionStorage.setItem('curbcutVisitorId', visitorId)
  }

  return visitorId
}

export default getVisitorId
