import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ThemeProvider } from "@mui/material";
import SideNav, { matches, currentModule } from "./SideNav";
import { workspaceTheme } from "../workspaceTheme";
import { AppDrawer, MetricCard } from "./WorkspaceUI";

describe("Tecnolog\u00edas Administrativas ELAD", () => {
  it.each([false,true])("mantiene el nombre corporativo accesible con el tema oscuro en %s", dark=>{
    const name = "Tecnolog\u00edas Administrativas ELAD";
    const nav = (compact:boolean) => <ThemeProvider theme={workspaceTheme(dark)}>
      <SideNav compact={compact} dark={dark} view="dashboard" go={vi.fn()} search={vi.fn()}/>
    </ThemeProvider>;
    const {rerender} = render(nav(false));
    expect(screen.getByRole("img",{name})).toHaveTextContent(/Tecnolog.as\s*Administrativas ELAD/);
    rerender(nav(true));
    expect(screen.getByRole("img",{name})).toBeVisible();
    expect(screen.getByRole("img",{name})).toHaveTextContent(/^$/);
  });
  it("busca sin acentos y agrupa las vistas internas", () => {
    expect(matches("  METRICAS ")[0].id).toBe("metricas");
    expect(matches("inexistente")).toHaveLength(0);
    expect(currentModule("clicmenu-blogs").id).toBe("sistemas");
  });
  it("mantiene etiquetas y navegación en modo compacto", () => {
    const go = vi.fn();
    render(<ThemeProvider theme={workspaceTheme(true)}>
      <SideNav canView compact dark view="mitienda-ventas" go={go} search={vi.fn()}/>
    </ThemeProvider>);
    expect(screen.getByRole("button",{name:"Sistemas"})).toHaveAttribute("aria-current","page");
    fireEvent.click(screen.getByRole("button",{name:"Usuarios"}));
    expect(go).toHaveBeenCalledWith("usuarios");
  });
  it("conserva el cero y permite cerrar el panel con Escape", () => {
    const close = vi.fn();
    render(<ThemeProvider theme={workspaceTheme(false)}>
      <AppDrawer label="Detalles" open onClose={close}>
        <MetricCard title="Cuentas" value={0} icon={null}/>
      </AppDrawer>
    </ThemeProvider>);
    expect(screen.getByText("0")).toBeVisible();
    fireEvent.keyDown(screen.getByRole("dialog",{name:"Detalles"}),{key:"Escape"});
    expect(close).toHaveBeenCalled();
  });
});
