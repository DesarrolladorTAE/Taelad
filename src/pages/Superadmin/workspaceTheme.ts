import { alpha, createTheme } from "@mui/material/styles";

export const tokens = (dark: boolean) => ({
  background: dark ? "#101114" : "#F7F8FA",
  surface: dark ? "#181A1F" : "#FFFFFF",
  secondary: dark ? "#20232A" : "#F1F3F5",
  border: dark ? "#2C3038" : "#E5E7EB",
  hover: dark ? "#525866" : "#CBD5E1",
  text: dark ? "#F1F5F9" : "#17212E",
  detail: dark ? "#A1A1AA" : "#64748B",
  muted: dark ? "#71717A" : "#94A3B8",
  brand: dark ? "#60A5FA" : "#086BC1",
  gold: dark ? "#D99A32" : "#CD8308",
  selected: dark ? "#192C44" : "#EFF6FF",
  button: dark ? "#E5E7EB" : "#17212E",
});

export function workspaceTheme(dark: boolean) {
  const t = tokens(dark);
  const heading = '"Plus Jakarta Sans", Inter, sans-serif';
  const title = { fontFamily: heading, fontWeight: 650, letterSpacing: "-.025em", color: t.text };
  const panel = { backgroundImage: "none", border: "1px solid " + t.border, borderRadius: 12 };
  return createTheme({
    spacing:8,
    zIndex:{drawer:1200,modal:1300,snackbar:1400,tooltip:1500},
    transitions:{duration:{shortest:120,shorter:150,short:180,standard:200,complex:240,enteringScreen:200,leavingScreen:150}},
    shape: { borderRadius: 4 },
    palette: {
      mode: dark ? "dark" : "light",
      background: { default: t.background, paper: t.surface },
      text: { primary: t.text, secondary: t.detail },
      primary: { main: t.brand }, secondary: { main: t.detail },
      success: { main: dark ? "#34D399" : "#059669" },
      warning: { main: dark ? "#FBBF24" : "#D97706" },
      error: { main: dark ? "#F87171" : "#DC2626" },
      info: { main: dark ? t.brand : "#2563EB" },
      divider: t.border, action: { hover: alpha(t.text,.045), selected: t.selected },
    },
    typography: {
      fontFamily: "Inter, system-ui, sans-serif",
      body1: { fontSize: 14 }, body2: { fontSize: 13 },
      h3: { ...title, fontSize: 32 }, h4: { ...title, fontSize: 29 },
      h5: { ...title, fontSize: 20 }, h6: { ...title, fontSize: 18 },
      button: { textTransform: "none", fontWeight: 550 },
    },
    components: {
      MuiCssBaseline: { styleOverrides: {
        body: { fontVariantNumeric: "tabular-nums", colorScheme: dark ? "dark" : "light" },
        "*": { scrollbarWidth: "thin", scrollbarColor: t.hover+" transparent" },
        "*:focus-visible, .MuiButtonBase-root.Mui-focusVisible": { outline: "2px solid "+t.brand, outlineOffset: 2 },
        "@media (prefers-reduced-motion: reduce)": {
          "*, *::before, *::after": { animationDuration: "0.01ms !important", transitionDuration: "0.01ms !important", animationIterationCount: "1 !important" },
        },
        ".MuiCard-root.MuiPaper-root, .MuiPaper-root.MuiTableContainer-root": { ...panel, boxShadow: "none" },
        ".MuiTypography-root.MuiTypography-h4": { ...title, fontSize: "clamp(24px,2vw,30px)" },
        ".MuiTypography-root.MuiTypography-h6": { ...title, fontWeight: 600 },
        ".MuiStack-root, .MuiGrid-item": { minWidth: 0 },
        ".swal2-popup": { background: t.surface, color: t.text, borderRadius: 12 },
        ".swal2-popup .swal2-confirm": { backgroundColor: t.button, color: t.surface },
      }},
      MuiButton: { defaultProps: { disableElevation: true }, styleOverrides: {
        root: { borderRadius: 8, minHeight: 40, "@media(pointer:coarse)":{minHeight:44}, transition: "background-color 150ms, transform 150ms", "&:active": { transform: "translateY(1px)" } },
        containedPrimary: { background: t.button, color: t.surface, "&:hover": { background: alpha(t.button,.88) } },
        outlinedPrimary: { borderColor: t.border, color: t.text, "&:hover": { borderColor: t.hover, background: t.secondary } },
      }},
      MuiPaper: { styleOverrides: { root: { backgroundImage: "none" }, rounded: { borderRadius: 12 } }},
      MuiCardContent: { styleOverrides: { root: { padding: 20, "&:last-child": { paddingBottom: 20 } } }},
      MuiTooltip:{defaultProps:{enterDelay:300},styleOverrides:{tooltip:{borderRadius:6,fontSize:12}}},
      MuiTableContainer: { styleOverrides: { root: { maxWidth: "100%", overflowX: "auto" } }},
      MuiTableCell: { styleOverrides: {
        root: { borderBottomColor: t.border, padding: "11px 16px", height: 52, fontSize: 14 },
        head: { background: t.secondary, color: t.text, fontWeight: 600, fontSize: 12, whiteSpace: "nowrap", height: 44 },
      }},
      MuiTableRow: { defaultProps: { hover: true }},
      MuiTablePagination:{styleOverrides:{toolbar:{flexWrap:"wrap",paddingBlock:4},displayedRows:{marginBottom:0},selectLabel:{marginBottom:0}}},
      MuiFormHelperText:{styleOverrides:{root:{fontSize:12,marginInline:0}}},
      MuiInputLabel:{styleOverrides:{root:{fontSize:14}}},
      MuiTextField: { defaultProps: { size: "small" }},
      MuiOutlinedInput: { styleOverrides: { root: { borderRadius: 8, minHeight: 42, backgroundColor: t.surface }, notchedOutline: { borderColor: t.hover } }},
      MuiChip: { styleOverrides: { root: ({ownerState,theme}) => {
        const key = ownerState.color;
        const color = key && key !== "default" ? theme.palette[key].main : t.detail;
        return { fontSize: 12, fontWeight: 550, borderRadius: 7, backgroundColor: alpha(color,.09),
          color: dark ? color : theme.palette.augmentColor({color:{main:color}}).dark, borderColor: alpha(color,.2) };
      }}},
      MuiTabs: { defaultProps: { variant: "scrollable", scrollButtons: "auto" }, styleOverrides: { root: { borderBottom: "1px solid "+t.border } }},
      MuiTab: { styleOverrides: { root: { minHeight: 46, transition: "color 180ms" } }},
      MuiSnackbar:{defaultProps:{anchorOrigin:{horizontal:"right",vertical:"bottom"}},styleOverrides:{root:{maxWidth:"calc(100vw - 24px)"}}},
      MuiDialog: { defaultProps:{transitionDuration:{enter:200,exit:150}},styleOverrides: { paper: { ...panel,borderRadius:16,maxHeight:"90dvh",overflowWrap:"anywhere", "@media(max-width:600px)": { margin: 8, width: "calc(100% - 16px)", maxHeight: "calc(100dvh - 16px)" } } }},
      MuiDialogTitle:{styleOverrides:{root:{...title,fontSize:19,padding:24,flexShrink:0,"@media(max-width:600px)":{padding:16}}}},
      MuiDialogContent:{styleOverrides:{root:{minWidth:0,overflowY:"auto","@media(max-width:600px)":{paddingInline:16}}}},
      MuiDialogActions: { styleOverrides: { root: { padding: "16px 24px", gap: 6, borderTop: "1px solid "+t.border, flexWrap: "wrap" } }},
      MuiDrawer: { defaultProps:{transitionDuration:240},styleOverrides: { paper: { maxWidth: "100vw", borderRadius: 0 } }},
      MuiPopover: { styleOverrides: { paper: { ...panel, boxShadow: "0 10px 32px rgba(0,0,0,.12)" } }},
      MuiAlert: { styleOverrides: { root: { borderRadius: 9, fontSize: 14, border:"1px solid "+t.border },message:{overflowWrap:"anywhere",minWidth:0} }},
    },
  });
}
