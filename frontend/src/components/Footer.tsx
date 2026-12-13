import { Link } from 'react-router-dom'

export default function Footer() {
  return (
    <footer className="inline-footer">
      <div className="footer-container">
        <div className="footer-columns">

          <div className="footer-brand">
            <Link to="/" className="footer-wordmark">
              InLine<span>.</span>
            </Link>
            <p>
              Discover and book live events,
              entertainment and experiences.
            </p>
          </div>

          <div className="footer-group">
            <h3>Explore</h3>
            <Link to="/">Discover events</Link>
            <span>Music</span>
            <span>Movies</span>
            <span>Comedy</span>
            <span>Sports</span>
            <span>Theatre</span>
            <span>Conferences</span>
          </div>

          <div className="footer-group">
            <h3>Your account</h3>
            <Link to="/bookings">My bookings</Link>
            <Link to="/">Browse events</Link>
          </div>

          <div className="footer-group">
            <h3>Information</h3>

            <details>
              <summary>About InLine</summary>
              <p>
                InLine is an event discovery and
                ticket reservation platform.
              </p>
            </details>

            <details>
              <summary>Booking &amp; cancellation</summary>
              <p>
                Bookings can be cancelled before
                an event begins from My bookings.
                Cancelled tickets are returned
                to available inventory.
              </p>
            </details>
          </div>

        </div>

        <div className="footer-bottom">
          <span>
            &copy; {new Date().getFullYear()} InLine.
            All rights reserved.
          </span>
          <span>India</span>
        </div>
      </div>
    </footer>
  )
}
