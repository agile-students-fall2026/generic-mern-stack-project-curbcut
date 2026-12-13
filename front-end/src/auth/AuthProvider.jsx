import { useState } from 'react'
import { AuthContext } from './AuthContext'

function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('token'))
  const [sessionExpired, setSessionExpired] = useState(false)

  function login(newToken) {
    localStorage.setItem('token', newToken)
    setToken(newToken)
    setSessionExpired(false)
  }

  // Forget the saved login, so this browser is logged out
  function logout() {
    localStorage.removeItem('token')
    setToken(null)
    setSessionExpired(false)
  }

  function expireSession() {
    logout()
    setSessionExpired(true)
  }

  return (
    <AuthContext.Provider
      value={{ token, login, logout, sessionExpired, expireSession }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export default AuthProvider
