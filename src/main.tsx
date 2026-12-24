import "@fontsource/barlow/400.css";
import "@fontsource/barlow/500.css";
import "@fontsource/barlow/600.css";
import "@fontsource/barlow-condensed/600.css";
import "@fontsource/barlow-condensed/700.css";
import { createRoot } from "react-dom/client";
import { initAppearance } from "@/hooks/useAppearance";
import App from "./App.tsx";
import "./index.css";

initAppearance();
createRoot(document.getElementById("root")!).render(<App />);
