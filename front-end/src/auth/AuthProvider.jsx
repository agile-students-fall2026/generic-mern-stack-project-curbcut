import { useState } from 'react'
import { AuthContext } from './AuthContext'

function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('token'))

  function login(newToken) {
    localStorage.setItem('token', newToken)
    setToken(newToken)
  }

  return (
    <AuthContext.Provider value={{ token, login }}>
      {children}
    </AuthContext.Provider>
  )
}

export default AuthProvider
