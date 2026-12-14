import { createRoot } from "react-dom/client";
import { StrictMode } from "react";
const root = createRoot(document.getElementById("root")!);
if (location.pathname === "/manage") {
  Promise.all([import("./App"), import("./styles.css")]).then(([{ App }]) =>
    root.render(<App />),
  );
} else
  import("./shop/Shop").then(({ Shop }) =>
    root.render(
      <StrictMode>
        <Shop />
      </StrictMode>,
    ),
  );
