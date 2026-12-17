import taecontaLogo from "../../assets/images/Tae/TAECONTA-HORIZONTAL-600x227.webp";
import { CatalogVisible, useSystemsAccess } from "../../services/useSystemsAccess";
import { Alert, Button, LinearProgress } from "@mui/material";
import Sistemas from "../Superadmin/components/Sistemas";
import { Navigate } from "react-router-dom";

import React from "react";
import { Routes, Route } from "react-router-dom";
import Shell from "./components/Shell";
import Desarrollo from "../desarrollo";
import { authSession } from "../../services/api";
import Dashboard from "./components/Dashboard";
import MiCuenta from "./components/MiCuenta";
import DatosFiscales from "./components/DatosFiscales";
import Configuracion from "./components/Configuracion";
import ProductosTae from "./components/ProductosTae";
import HistorialCompras from "./components/HistorialCompras";
import TaeTeDaMas from "./components/TaeTeDaMas";
import SistemaDetalle from "./components/SistemaDetalle";

export default function UsersApp() {
  const {access,accessError,refresh} = useSystemsAccess();
  if (Number(authSession.getSession()?.user?.role) === 4) {
    return <Navigate replace to="/superadmin" />;
  }
  return (
    <CatalogVisible.Provider value={access?.permissions.view === true}>
    <Routes>
      <Route path="/desarrollo" element={<Shell title="Desarrollo"><Desarrollo /></Shell>} />
      <Route path="/sistemas" element={
        accessError ? <Shell title="Panel"><Alert severity="error" action={<Button onClick={refresh}>Reintentar</Button>}>{accessError}</Alert></Shell> :
        !access ? <LinearProgress/> :
        access.permissions.view ? <Shell title="Sistemas"><Sistemas access={access} refresh={refresh}/></Shell> :
        <Navigate replace to="/panel"/>
      }/>
      <Route path="/" element={<Shell title="Panel de Sistemas"><Dashboard/></Shell>} />
      <Route path="/mi-cuenta" element={<Shell title="Mi cuenta"><MiCuenta/></Shell>} />
      <Route path="/datos-fiscales" element={<Shell title="Datos fiscales"><DatosFiscales/></Shell>} />
      <Route path="/configuracion" element={<Shell title="Configuración"><Configuracion/></Shell>} />

      {/* Secciones nuevas */}
      <Route path="/productos-tae" element={<Shell title="Productos TAE"><ProductosTae/></Shell>} />
      <Route path="/historial-compras" element={<Shell title="Historial de compras"><HistorialCompras/></Shell>} />
      <Route path="/tae-te-da-mas" element={<Shell title="TAE te da más"><TaeTeDaMas/></Shell>} />

      {/* Detalles por sistema */}
      <Route path="/sistema/taeconta" element={<Shell title="TAECONTA"><SistemaDetalle title="TAECONTA" image={taecontaLogo} /></Shell>} />
      <Route path="/sistema/mitienda" element={<Shell title="MiTiendaEnLineaMX"><SistemaDetalle title="MiTiendaEnLineaMX" image="/tae.png" /></Shell>} />
      <Route path="/sistema/telorecargo" element={<Shell title="Te Lo Recargo"><SistemaDetalle title="Te Lo Recargo" image="/tae.png" /></Shell>} />
      <Route path="/sistema/tbt" element={<Shell title="The Business Ticket"><SistemaDetalle title="The Business Ticket" image="/tae.png" /></Shell>} />
    </Routes>
    </CatalogVisible.Provider>

  );
}
