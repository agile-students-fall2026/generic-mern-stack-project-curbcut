import { useState } from 'react'
import { AuthContext } from './AuthContext'

function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('token'))
  const [sessionExpired, setSessionExpired] = useState(false)
  const [reportDraft, setReportDraft] = useState(null)
  const [updateDraft, setUpdateDraft] = useState(null)
  const [draftOwnerId, setDraftOwnerId] = useState(null)

  function clearDrafts() {
    setReportDraft(null)
    setUpdateDraft(null)
    setDraftOwnerId(null)
  }

  function login(newToken, userId) {
    if (!userId || userId !== draftOwnerId) {
      clearDrafts()
    }
    localStorage.setItem('token', newToken)
    setToken(newToken)
    setSessionExpired(false)
  }

  // Forget the saved login, so this browser is logged out
  function logout() {
    localStorage.removeItem('token')
    setToken(null)
    setSessionExpired(false)
    clearDrafts()
  }

  function expireSession() {
    localStorage.removeItem('token')
    setToken(null)
    setSessionExpired(true)
  }

  return (
    <AuthContext.Provider
      value={{
        token,
        login,
        logout,
        sessionExpired,
        expireSession,
        reportDraft,
        setReportDraft,
        updateDraft,
        setUpdateDraft,
        setDraftOwnerId,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export default AuthProvider
