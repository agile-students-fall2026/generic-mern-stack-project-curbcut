import { useContext } from 'react'
import { Link } from 'react-router-dom'
import { AuthContext } from '../auth/AuthContext'
import './AccountPage.css'

// The Account tab: log in or out, supported buildings and about CurbCut
function AccountPage() {
  const { token, logout } = useContext(AuthContext)

  return (
    <main className="account">
      <h1 className="account__title">Account</h1>

      {/* Logged in: show Log out */}
      {token && (
        <div>
          <p>You are logged in.</p>
          <button type="button" className="account__button" onClick={logout}>
            Log out
          </button>
        </div>
      )}

      {/* Logged out: show Log in and Sign up */}
      {!token && (
        <div>
          <Link to="/login" className="account__button">
            Log in
          </Link>
          <Link to="/signup" className="account__button">
            Sign up
          </Link>
        </div>
      )}

      <nav className="account__links" aria-label="More">
        <Link to="/buildings" className="account__link">
          Supported buildings
        </Link>
        <Link to="/about" className="account__link">
          About CurbCut
        </Link>
      </nav>
    </main>
  )
}

export default AccountPage
