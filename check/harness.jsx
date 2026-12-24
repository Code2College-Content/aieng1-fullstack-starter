// Renders your pages for the check, the way a browser would, without opening one.
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router";

export function mount(container, Component, props, url, onCrash) {
  const root = createRoot(container, { onUncaughtError: onCrash });
  root.render(
    <MemoryRouter initialEntries={[url]}>
      <Component {...props} />
    </MemoryRouter>
  );
  return root;
}
