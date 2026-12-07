// The shared page header. It uses the same look as the Document Hub header.
// title:    the page title
// subtitle: optional line under the title
// actions:  optional buttons shown on the right (stacked full-width on phones)
export default function PageHeader({ title, subtitle, actions }) {
  return (
    <header className="page-hero">
      <div className="page-hero-text">
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {actions && <div className="page-hero-actions">{actions}</div>}
    </header>
  );
}