import { Link } from "react-router";
import { countLabel } from "../lib/labels.js";
import { nouns } from "../lib/theme.js";

// The top of every page: your product's name, your tagline, the count line and the links.
// The count line waits until your items are here, so a failed load never says there are none.
export default function Header({ name, tagline, count, saved, status }) {
  return (
    <header className="header">
      <div className="brand">
        <Link to="/" className="name">
          {name}
        </Link>
        <p className="tagline">{tagline}</p>
        {status === "ready" && <p className="count-line">{countLabel(count, nouns.item)}</p>}
      </div>
      <nav className="nav">
        <Link to="/">Home</Link>
        <Link to="/saved">
          {nouns.saved_list}{" "}
          <span className="count" data-check="saved-count">
            {/* S05 step 1: replace the 0 with the length of your saved list */}
            0
          </span>
        </Link>
        <Link to="/send">Send a {nouns.request}</Link>
      </nav>
    </header>
  );
}
