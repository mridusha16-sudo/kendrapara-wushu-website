export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-grid">
        <div>
          <h3>Kendrapara Wushu</h3>
          <p>
            Kendrapara District Wushu Association. Promoting Wushu and
            encouraging sporting excellence.
          </p>
        </div>

        <div>
          <h4>Quick Links</h4>
          <a href="#about">About</a>
          <a href="#dojos">Dojos</a>
          <a href="#testimonials">Testimonials</a>
          <a href="#gallery">Gallery</a>
        </div>

        <div>
          <h4>Information</h4>
          <a href="#camps">Camps & Events</a>
          <a href="#location">Find Us</a>
          <a href="#achievements">Achievements</a>
          <a href="#videos">Videos</a>
        </div>

        <div>
          <h4>Legal</h4>
          <a href="#privacy">Privacy Policy</a>
          <a href="#terms">Terms & Conditions</a>
        </div>
      </div>

      <div className="footer-bottom">
        © {new Date().getFullYear()} Kendrapara District Wushu Association. All
        rights reserved.
      </div>
    </footer>
  )
}
