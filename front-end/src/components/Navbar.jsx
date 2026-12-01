import { Link } from 'react-router-dom'
import './Navbar.css'

// The header on every screen. The main sections are in the bottom bar.
function Navbar() {
  return (
    <header className="navbar">
      <Link to="/" className="navbar__home-link">
        CurbCut
      </Link>
    </header>
  )
}

export default Navbar
