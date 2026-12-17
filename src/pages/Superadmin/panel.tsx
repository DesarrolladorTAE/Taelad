import { DevelopmentProvider } from "../desarrollo/Access";
import Shell from "./components/Shell";
import Desarrollo from "../desarrollo";

import Dashboard from "./components/Dashboard";
import Usuarios from "./components/Usuarios";
import Metricas from "./components/Metricas";
import Sistemas from "./components/Sistemas";
import Facturacion from "./components/Facturacion";
import Configuracion from "./components/Configuracion";

import MiTiendaDashboard from "./components/MiTiendaDashboard";
import MiTiendaTiendas from "./components/MiTiendaTiendas";
import MiTiendaVentas from "./components/MiTiendaVentas";
import MiTiendaSuscripcionesGlobal from "./components/MiTiendaSuscripcionesGlobal";

import ClicMenuDashboard from "./components/ClicMenu/ClicMenuDashboard";
import ClicMenuInicio from "./components/ClicMenu/ClicMenuInicio";

import TeaTeDaMas from "./components/TeaTeDaMas";
import BlogAdminShell from "./components/Blogs/BlogAdminShell";
import TablaServices from "./components/TablaServices";
import EquipmentPage from "./equipment/EquipmentPage";

import TaecontaSystemPage from "./taeconta-system/TaecontaSystemPage";

export default function SuperAdminPanel() {
  return (
    <DevelopmentProvider><Shell>
      {(darkMode, view, setView, access, refresh) => {
        switch (view) {
          case "desarrollo":
          case "residencias":
          case "proyectos-residencia":
          case "comparativa":
          case "config-evaluaciones":
            return <Desarrollo section={view} refreshSystems={refresh} />;
          /* =====================================================
             GENERAL
          ===================================================== */

          case "dashboard":
            return (
              <Dashboard
                setView={setView}
                darkMode={darkMode}
              />
            );

          case "metricas":
            return (
              <Metricas
                darkMode={darkMode}
                setView={setView}
              />
            );

          case "sistemas":
            return (
              <Sistemas access={access} refresh={refresh}
                setView={setView}
              />
            );

          /* =====================================================
             TAECONTA
          ===================================================== */

          case "taeconta-inicio":
          case "taeconta-informacion":
            return (
              <TaecontaSystemPage />
            );

          /* =====================================================
             OTROS MÓDULOS
          ===================================================== */

          case "tea-te-da-mas":
            return (
              <TeaTeDaMas />
            );

          case "facturacion":
            return (
              <Facturacion />
            );

          case "usuarios":
            return (
              <Usuarios />
            );

          case "equipos":
            return <EquipmentPage />;

          case "tabla_services":
            return (
              <TablaServices
                volver={() =>
                  setView("dashboard")
                }
              />
            );

          case "configuracion":
            return (
              <Configuracion />
            );

          /* =====================================================
             MI TIENDA EN LÍNEA MX
          ===================================================== */

          case "mitienda-dashboard":
            return (
              <MiTiendaDashboard
                setView={setView}
              />
            );

          case "mitienda-tiendas":
            return (
              <MiTiendaTiendas
                setView={setView}
              />
            );

          case "mitienda-ventas":
            return (
              <MiTiendaVentas
                setView={setView}
              />
            );

          case "mitienda-suscripciones":
            return (
              <MiTiendaSuscripcionesGlobal
                setView={setView}
              />
            );

          /*
           * La card Blogs de MiTiendaDashboard entra
           * DIRECTAMENTE al administrador de blogs.
           *
           * No pasa por ninguna pantalla intermedia
           * de Blogs / Historial de ventas.
           */
          case "mitienda-blogs":
            return (
              <BlogAdminShell
                systemId={2}
                systemName="Mi Tienda en Línea MX"
                backView="mitienda-dashboard"
                setView={setView}
              />
            );

          /* =====================================================
             CLIC MENÚ
          ===================================================== */

          case "clicmenu-inicio":
            return (
              <ClicMenuInicio
                setView={setView}
              />
            );

          case "clicmenu":
            return (
              <ClicMenuDashboard />
            );

          case "clicmenu-blogs":
            return (
              <BlogAdminShell
                systemId={3}
                systemName="ClicMenu"
                backView="clicmenu-inicio"
                setView={setView}
              />
            );

          /* =====================================================
             TECNOLOGÍAS ADMINISTRATIVAS ELAD
          ===================================================== */

          case "elad-blog":
            return (
              <BlogAdminShell
                systemId={5}
                systemName="Tecnologías Administrativas ELAD"
                backView="sistemas"
                setView={setView}
              />
            );

          /* =====================================================
             FALLBACK
          ===================================================== */

          default:
            return (
              <Dashboard
                darkMode={darkMode}
              />
            );
        }
      }}
    </Shell></DevelopmentProvider>
  );
}
