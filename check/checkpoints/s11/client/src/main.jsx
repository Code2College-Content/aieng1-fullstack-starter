import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import PageError, { PageBroke } from "./dev/PageError.jsx";
import { installDevTools } from "./dev/devtools.js";
import "./styles.css";

if (import.meta.env.DEV) {
  installDevTools(window);
}

const root = createRoot(document.getElementById("root"));

// App is loaded this way so that a file that can't load at all still says why on the page.
import("./App.jsx").then(
  ({ default: App }) => {
    root.render(
      <StrictMode>
        <PageError>
          <BrowserRouter>
            <App />
          </BrowserRouter>
        </PageError>
      </StrictMode>
    );
  },
  (error) => {
    const mistake = /dynamically imported/.test(error.message);
    root.render(<PageBroke message={mistake ? "One of your files can't be read. The red text names the file and the line." : error.message} />);
  }
);
