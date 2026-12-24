import { Component, useEffect } from "react";
import DevStrip from "./DevStrip.jsx";

// Development help. Never edited by you.
// What the page shows in place of nothing when one of your files stops it.
export function PageBroke({ message, where }) {
  // The next save loads the page from the top, so a fixed file brings it back by itself.
  useEffect(() => {
    if (!import.meta.hot) return;
    const reload = () => window.location.reload();
    import.meta.hot.on("vite:beforeUpdate", reload);
    return () => import.meta.hot.off("vite:beforeUpdate", reload);
  }, []);
  return (
    <main className="page-error" role="alert">
      <h1>Something in your page broke</h1>
      <p className="words">{message}</p>
      {where && <p>It happened in {where}.</p>}
      <p>Look at the last line you changed. Fix it and save, and your page comes back.</p>
      <DevStrip />
    </main>
  );
}

// "at Card (http://...)" in Chrome and Edge, "Card@http://..." in Firefox and Safari.
// The first name with a capital letter is the component that broke.
export function componentName(stack) {
  const match = String(stack || "").match(/^\s*(?:at )?([A-Z]\w*)/m);
  return match ? match[1] : "";
}

export default class PageError extends Component {
  state = { error: null, where: "" };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    this.setState({ where: componentName(info.componentStack) });
  }

  render() {
    const { error, where } = this.state;
    if (!error) return this.props.children;
    return <PageBroke message={String((error && error.message) || error)} where={where} />;
  }
}
