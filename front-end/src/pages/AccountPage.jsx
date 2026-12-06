import { Link } from 'react-router-dom'
import './AccountPage.css'

// The Account tab: log in, supported buildings and about CurbCut
function AccountPage() {
  return (
    <main className="account">
      <h1 className="account__title">Account</h1>

      {/* Abdullah's Log in page goes at /login */}
      <Link to="/login" className="account__button">
        Log in
      </Link>
      <Link to="/signup" className="account__button">
        Sign up
      </Link>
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
