function getTokenUserId(token) {
  try {
    const payload = token.split('.')[1]
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/')
    const data = JSON.parse(atob(base64))

    return data.sub || null
  } catch {
    return null
  }
}

export default getTokenUserId
