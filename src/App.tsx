import { lazy, Suspense } from "react";
import { DialogProvider } from "./pages/Superadmin/ui/dialogs";
import { ToastProvider } from "./pages/Superadmin/ui/feedback";
import {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  BrowserRouter, useLocation,
} from "react-router-dom";

import {
  CssBaseline,
  ThemeProvider,
} from "@mui/material";

import AOS from "aos";

import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap/dist/js/bootstrap.bundle.min.js";
import "aos/dist/aos.css";
import "./assets/css/materialdesignicons.min.css";
import "./assets/scss/style.scss";
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";

import { getTheme } from "./theme";
import AllRoutes from "./routes/Routes";

import { workspaceTheme } from "./pages/Superadmin/workspaceTheme";

const Playground = import.meta.env.DEV ? lazy(()=>import("./pages/Superadmin/ui/Playground")) : null;

export default function App() {
  return <BrowserRouter><ThemedRoutes /></BrowserRouter>;
}

function ThemedRoutes() {
  const path = useLocation().pathname;
  const admin = /^\/(?:superadmin|panel\/sistemas)(?:\/|$)/i.test(useLocation().pathname);

  const [darkMode, setDarkMode] =
    useState<boolean>(() => {
      return (
        localStorage.getItem("theme") === "dark" || (admin && !localStorage.getItem("theme") && localStorage.getItem("darkMode")==="true")
      );
    });

  useEffect(() => {
    AOS.init();
  }, []);

  useEffect(() => {
    const syncTheme = () => {
      setDarkMode(
        localStorage.getItem("theme") === "dark" || (admin && !localStorage.getItem("theme") && localStorage.getItem("darkMode")==="true")
      );
    };

    window.addEventListener(
      "storage",
      syncTheme
    );

    syncTheme();
    if (admin && !document.getElementById("workspace-fonts")) {
      const link = document.createElement("link");
      link.id = "workspace-fonts";
      link.rel = "stylesheet";
      link.href = "https://fonts.googleapis.com/css2?family=Inter:wght@400;450;500;550;600;700&family=Plus+Jakarta+Sans:wght@500;600;650;700&display=swap";
      document.head.append(link);
    }
    window.addEventListener("tae-theme", syncTheme);
    const interval =
      window.setInterval(
        syncTheme,
        300
      );

    return () => {
      window.removeEventListener(
        "storage",
        syncTheme
      );

      window.removeEventListener("tae-theme", syncTheme);
      window.clearInterval(
        interval
      );
    };
  }, [admin]);

  const theme = useMemo(
    () => admin ? workspaceTheme(darkMode) : getTheme(darkMode),
    [admin, darkMode]
  );

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />

      {Playground && path==="/superadmin/componentes" ? <Suspense fallback="Cargando…"><Playground/></Suspense> : <ToastProvider><DialogProvider><AllRoutes /></DialogProvider></ToastProvider>}
    </ThemeProvider>
  );
}