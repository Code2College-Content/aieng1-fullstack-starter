import { useState } from "react";
import { Routes, Route } from "react-router";
import Header from "./components/Header.jsx";
import Home from "./pages/Home.jsx";
import Saved from "./pages/Saved.jsx";
import Send from "./pages/Send.jsx";
import DevStrip from "./dev/DevStrip.jsx";
import { product, themeStyle } from "./lib/theme.js";
import { addSaved, removeSaved } from "./lib/saved.js";

// The frame of every page: the Header, then the page for this address.
export default function App() {
  // S06 step 2: from session 6 these two lines go, and useItems() gives you items and status.
  const items = product.items;
  const status = "ready";
  const [saved, setSaved] = useState([]);

  function onSave(item) {
    setSaved(addSaved(saved, item));
  }

  function onRemove(id) {
    setSaved(removeSaved(saved, id));
  }

  return (
    <div className="app" style={themeStyle}>
      <Header name={product.name} tagline={product.tagline} count={items.length} saved={saved} status={status} />
      <Routes>
        <Route path="/" element={<Home items={items} onSave={onSave} />} />
        <Route path="/saved" element={<Saved saved={saved} onRemove={onRemove} />} />
        <Route path="/send" element={<Send items={items} />} />
      </Routes>
      <DevStrip />
    </div>
  );
}
