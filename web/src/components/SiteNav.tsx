import { NavLink } from "react-router-dom";

export function SiteNav() {
  return (
    <nav className="site-nav">
      <NavLink to="/" end className={({ isActive }) => (isActive ? "active" : "")}>
        Demo
      </NavLink>
      <NavLink to="/docs" className={({ isActive }) => (isActive ? "active" : "")}>
        Documentation
      </NavLink>
    </nav>
  );
}
