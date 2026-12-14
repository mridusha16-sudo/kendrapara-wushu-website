import './Footer.css'
const currentYear = new Date().getFullYear()

export default function Footer({ content, navigation }) {
  return (
    <footer className="footer">
      <div className="footer-grid">
        <div>
          <h3>{content.brand}</h3>
          <p>{content.description}</p>
        </div>

        {navigation.map((group) => (
          <div key={group.title}>
            <h4>{group.title}</h4>
            {group.links.map(({ label, id }) => (
              <a href={`#${id}`} key={id}>
                {label}
              </a>
            ))}
          </div>
        ))}
      </div>

      <div className="footer-bottom">
        © {currentYear} {content.copyright}
      </div>
    </footer>
  )
}
