import { workspaceTheme } from "../../Superadmin/workspaceTheme";
import { useLocation } from "react-router-dom";
import React, { useMemo, useState } from "react";
import {
  ThemeProvider,
  useMediaQuery,
  createTheme,
  CssBaseline,
  Box,
  AppBar,
  Toolbar,
  Typography,
  IconButton,
  Drawer,
  FormControlLabel,
  Switch,
  Avatar,
} from "@mui/material";
import MenuIcon from "@mui/icons-material/Menu";
import SideNav from "./SideNav";

export const brandBlue = "#1577CE" as const;
export const brandOrange = "#C77B1C" as const;
export const brandBlack = "#0B0B0B" as const;
export const brandWhite = "#FFFFFF" as const;

const drawerWidth = 260;

function useBrandTheme(mode: "light" | "dark" = "light") {
  return useMemo(
    () =>
      createTheme({
        palette: {
          mode,
          primary: { main: brandBlue },
          secondary: { main: brandOrange },
          background: {
            default: mode === "dark" ? "#0A0A0A" : brandWhite,
            paper: mode === "dark" ? "#111213" : "#F8FAFC",
          },
          text: {
            primary: mode === "dark" ? brandWhite : "#0E141B",
            secondary: mode === "dark" ? "#D1D5DB" : "#334155",
          },
        },
        shape: { borderRadius: 16 },
        typography: {
          fontFamily: [
            "Inter",
            "system-ui",
            "Segoe UI",
            "Roboto",
            "Helvetica Neue",
            "Arial",
          ].join(","),
          h4: { fontWeight: 700, letterSpacing: -0.3 },
          h5: { fontWeight: 700, letterSpacing: -0.2 },
          button: { textTransform: "none", fontWeight: 600 },
        },
      }),
    [mode]
  );
}

export default function Shell({
  children,
  title = "",
}: {
  children: React.ReactNode;
  title?: string;
}) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"light" | "dark">("light");
  const baseTheme = useBrandTheme(mode);
  const catalog = useLocation().pathname.replace(/\/$/,"")==="/panel/sistemas";
  const theme = useMemo(()=>catalog ? workspaceTheme(mode==="dark") : baseTheme,[catalog,mode,baseTheme]);
  const desktop = useMediaQuery(theme.breakpoints.up("md"));
  React.useEffect(()=>{ if (desktop) setOpen(false); },[desktop]);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />

      <Box
        sx={{
          display: "flex",
          flexDirection: "column",
          minHeight: "100dvh",
          bgcolor: "background.default",
        }}
      >
        <AppBar
          position="sticky"
          color="transparent"
          elevation={0}
          sx={{
            width: { xs: "100%", md: `calc(100% - ${drawerWidth}px)` },
            ml: { xs: 0, md: `${drawerWidth}px` },
            borderBottom: `1px solid ${
              theme.palette.mode === "dark"
                ? "rgba(255,255,255,0.08)"
                : "rgba(0,0,0,0.08)"
            }`,
            backdropFilter: "blur(8px)",
            background:
              theme.palette.mode === "dark"
                ? "rgba(10,10,10,0.82)"
                : "rgba(255,255,255,0.82)",
          }}
        >
          <Toolbar
            sx={{
              minHeight: { xs: 56, sm: 64 },
              px: { xs: 1.5, sm: 2 },
              gap: 1,
            }}
          >
            <IconButton
              aria-label={"Abrir men\u00fa"} aria-expanded={open}
              color="inherit"
              onClick={() => setOpen(true)}
              sx={{
                display: { xs: "inline-flex", md: "none" },
                mr: 0.5,
              }}
            >
              <MenuIcon />
            </IconButton>

            <Typography
              variant="h6"
              sx={{
                flexGrow: 1,
                fontWeight: 700,
                fontSize: { xs: 16, sm: 20 },
                minWidth: 0, overflowWrap: "anywhere", py: 1, lineHeight: 1.3,
              }}
            >
              {title || "Panel de Sistemas"}
            </Typography>

            <FormControlLabel
              sx={{
                m: 0,
                flexShrink: 0,
                "& .MuiFormControlLabel-label": { display:{xs:"none",sm:"block"} },
              }}
              control={
                <Switch
                  inputProps={{"aria-label":"Modo oscuro"}}
                  checked={mode === "dark"}
                  onChange={() =>
                    setMode(mode === "dark" ? "light" : "dark")
                  }
                />
              }
              label={mode === "dark" ? "Oscuro" : "Claro"}
            />

            <IconButton color="inherit">
              <Avatar sx={{ width: 32, height: 32, bgcolor: brandBlue }}>
                R
              </Avatar>
            </IconButton>
          </Toolbar>
        </AppBar>

        <Drawer
          variant="temporary"
          open={open && !desktop}
          onClose={() => setOpen(false)}
          ModalProps={{ keepMounted: false }}
          sx={{
            display: { xs: "block", md: "none" },
            "& .MuiDrawer-paper": {
              width: "min(288px, 90vw)",
              boxSizing: "border-box",
              overflowX: "hidden",
            },
          }}
        >
          <SideNav onNavigate={() => setOpen(false)} />
        </Drawer>

        <Drawer
          variant="permanent"
          open
          sx={{
            width: 0,
            flexShrink: 0,
            display: { xs: "none", md: "block" },
            "& .MuiDrawer-paper": {
              width: drawerWidth,
              boxSizing: "border-box",
              overflowX: "hidden",
              borderRight:
                theme.palette.mode === "dark"
                  ? "1px solid rgba(255,255,255,0.08)"
                  : "1px solid rgba(0,0,0,0.08)",
            },
          }}
        >
          <SideNav />
        </Drawer>

        <Box
          component="main"
          sx={{
            flexGrow: 1,
            minWidth: 0,
            width: { xs: "100%", md: `calc(100% - ${drawerWidth}px)` },
            p: { xs: 1.5, sm: 2, md: 3 },
            ml: { xs: 0, md: drawerWidth+"px" },
            overflowX: "auto",
            "& .MuiStack-root, & .MuiGrid-item": { minWidth: 0 },
          }}
        >
          {children}
        </Box>
      </Box>
    </ThemeProvider>
  );
}