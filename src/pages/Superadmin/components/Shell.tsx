import { useDevelopment } from "../../desarrollo/Access";
import { useSystemsAccess } from "../../../services/useSystemsAccess";
import { Access } from "../../../services/systems";
import { Alert, LinearProgress } from "@mui/material";
import { WorkspaceIcon } from "./WorkspaceUI";
import { ReactNode, useEffect, useRef, useState } from "react";
import { Avatar, Box, Button, Dialog, DialogContent, DialogTitle, Drawer, IconButton, Menu, MenuItem, TextField, Tooltip, Typography, useMediaQuery, useTheme } from "@mui/material";
import { LuBell, LuMoon, LuPanelLeft, LuSearch, LuSun, LuX } from "react-icons/lu";
import { useNavigate } from "react-router-dom";
import { usersApi } from "../../../services/api";
import SideNav, { currentModule, matches } from "./SideNav";

type Props = { children: (dark:boolean, view:string, go:(id:string)=>void, access?:Access, refresh?:()=>void)=>ReactNode };

export default function Shell({children}:Props) {
  const navigate = useNavigate();
  const theme = useTheme();
  const dark = theme.palette.mode === "dark";
  const desktop = useMediaQuery(theme.breakpoints.up("md"));
  const [compact,setCompact] = useState(()=>localStorage.getItem("tae.compact")==="1");
  const [mobile,setMobile] = useState(false);
  useEffect(()=>{ if (desktop) setMobile(false); },[desktop]);
  const [view,setView] = useState(()=>localStorage.getItem("superadmin_view") || "dashboard");
  const [search,setSearch] = useState(false);
  const [query,setQuery] = useState("");
  const [anchor,setAnchor] = useState<HTMLElement|null>(null);
  const [user,setUser] = useState<{name?:string;apellidos?:string;email?:string}>();
  const [alerts,setAlerts] = useState(false);
  const main = useRef<HTMLElement>(null);
  const width = compact ? 72 : 248;
  const name = [user?.name,user?.apellidos].filter(Boolean).join(" ") || "Mi cuenta";
  const {access,accessError,refresh} = useSystemsAccess();
  const canView = access?.permissions.view === true;
  const blocked = view === "sistemas" && !canView;
  const section = currentModule(blocked ? "dashboard" : view);
  const residency = useDevelopment()?.mode;
  const results = matches(query,canView,residency);
  useEffect(()=>{
    if (blocked && access) {
      setView("dashboard");
      localStorage.setItem("superadmin_view","dashboard");
    }
  },[blocked,access]);

  useEffect(()=>{
    usersApi.getMe().then(({data})=>setUser(data.data ?? data.user ?? data))
      .catch(error=>console.error("Error cargando usuario",error));
    const key = (e:KeyboardEvent)=>{
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase()==="k" && !document.querySelector('[role="dialog"]')) {
        e.preventDefault();
        setSearch(true);
      }
    };
    window.addEventListener("keydown",key);
    return ()=>window.removeEventListener("keydown",key);
  },[]);
  useEffect(()=>{
    for (const node of [document.body,document.documentElement]) {
      node.classList.toggle("dark",dark);
      node.classList.toggle("light",!dark);
    }
  },[dark]);
  useEffect(()=>{
    if(main.current) main.current.scrollTop=0;
    localStorage.setItem("superadmin_view",view);
  },[view]);
  useEffect(()=>{
    if (!alerts || !main.current) return;
    const focus = ()=>{
      const target = document.getElementById("workspace-alerts") || main.current?.querySelector<HTMLElement>('[role="alert"][data-error]');
      if(target) {
        target.focus();
        target.scrollIntoView({block:"center"});
        setAlerts(false);
      }
    };
    const observer = new MutationObserver(focus);
    observer.observe(main.current,{childList:true,subtree:true});
    focus();
    return ()=>observer.disconnect();
  },[alerts]);
  function go(id:string) {
    setAlerts(false);
    setMobile(false);
    setSearch(false);
    setQuery("");
    setAnchor(null);
    localStorage.setItem("superadmin_view",id);
    setView(id);
    if(id==="tea-te-da-mas") window.setTimeout(()=>window.dispatchEvent(new Event("tea-te-da-mas:reset")),0);
  }
  function toggleTheme(){
    localStorage.setItem("theme", dark?"light":"dark");
    localStorage.setItem("darkMode",String(!dark));
    window.dispatchEvent(new Event("tae-theme"));
  }
  const props = {dark,canView,residency,view:blocked?"dashboard":view,go,search:()=>setSearch(true)};
  const modeLabel = dark?"Activar modo claro":"Activar modo oscuro";
  return <Box sx={{display:"flex",height:"100dvh",bgcolor:"background.default",color:"text.primary"}}>
    {desktop ? <Box sx={{width,flexShrink:0,borderRight:1,borderColor:"divider",transition:"width 240ms",overflow:"hidden"}}>
      <SideNav {...props} compact={compact}/>
    </Box> : <Drawer open={mobile} onClose={()=>setMobile(false)} PaperProps={{sx:{width:"min(288px, 90vw)",pt:"env(safe-area-inset-top)"}}}>
      <SideNav {...props} compact={false}/>
    </Drawer>}
    <Box sx={{flex:1,minWidth:0,display:"flex",flexDirection:"column"}}>
      <Box component="header" sx={{minHeight:64,py:1,flexShrink:0,display:"flex",alignItems:"center",px:{xs:1,md:3},gap:{xs:0,sm:1},borderBottom:1,borderColor:"divider",bgcolor:"background.paper","& .MuiIconButton-root":{width:40,height:40}}}>
        <IconButton aria-expanded={desktop?!compact:mobile} aria-label="Alternar menú" onClick={()=>{
          if(!desktop) return setMobile(true);
          localStorage.setItem("tae.compact",compact?"0":"1");
          setCompact(!compact);
        }}><WorkspaceIcon icon={LuPanelLeft}  size={19}/></IconButton>
        <Box component="nav" aria-label="Ruta actual" sx={{flex:1,minWidth:0,display:"flex",flexWrap:"wrap",alignItems:"center",overflowWrap:"anywhere"}}>
          <Typography variant="body2" color="text.secondary" sx={{display:{xs:"none",md:"block"},mr:1.5}}>{section.group}　/</Typography>
          <Typography variant="body2" fontWeight={600} sx={{minWidth:0,lineHeight:1.3}}>{view==="residencias"&&residency==="personal"?"Mi residencia":section.label}{view!==section.id && " / "+view.replaceAll("-"," ")}</Typography>
        </Box>
        <Button aria-label="Buscar módulos" onClick={()=>setSearch(true)} sx={{gap:2,px:{xs:1,sm:1.5},color:"text.secondary",minWidth:40,flexShrink:0,bgcolor:{sm:"background.default"}}}>
          <WorkspaceIcon icon={LuSearch}  size={18}/><Box component="span" sx={{display:{xs:"none",sm:"inline"}}}>Buscar　 Ctrl K</Box>
        </Button>
        <Tooltip title="Ver alertas del dashboard"><IconButton aria-label="Ver alertas del dashboard" onClick={()=>{go("dashboard");setAlerts(true)}}><WorkspaceIcon icon={LuBell}  size={19}/></IconButton></Tooltip>
        <Tooltip title={modeLabel}><IconButton aria-label={modeLabel} onClick={toggleTheme}>{dark?<WorkspaceIcon icon={LuSun}  size={19}/>:<WorkspaceIcon icon={LuMoon}  size={19}/>}</IconButton></Tooltip>
        <IconButton aria-label="Menú de usuario" onClick={e=>setAnchor(e.currentTarget)}>
          <Avatar sx={{width:32,height:32,fontSize:13,fontWeight:600,bgcolor:"action.selected",color:"primary.main"}}>{name[0].toUpperCase()}</Avatar>
        </IconButton>
      </Box>
      <Menu anchorEl={anchor} open={!!anchor} onClose={()=>setAnchor(null)}>
        <Box sx={{px:2,py:1,overflowWrap:"anywhere"}}>{name}<Typography variant="body2" color="text.secondary">{user?.email}</Typography></Box>
        <MenuItem onClick={()=>go("configuracion")}>Configuración</MenuItem>
        <MenuItem onClick={()=>{
          ["token","TOKEN","AUTH_TOKEN","USER","superadmin_view"].forEach(key=>localStorage.removeItem(key));
          navigate("/auth/login");
        }}>Cerrar sesión</MenuItem>
      </Menu>
      <Dialog open={search} onClose={()=>setSearch(false)} fullWidth maxWidth="xs" aria-labelledby="search-title">
        <DialogTitle id="search-title">Buscar módulos
          <IconButton aria-label="Cerrar" sx={{float:"right"}} onClick={()=>setSearch(false)}><WorkspaceIcon icon={LuX}  size={18}/></IconButton>
        </DialogTitle>
        <DialogContent>
          <TextField autoFocus fullWidth label="Nombre del módulo" sx={{my:1}} value={query} onChange={e=>setQuery(e.target.value)}
            onKeyDown={e=>{if(e.key==="Enter" && results.length) go(results[0].id)}}/>
          {results.map(({id,label,icon:Icon})=><Button fullWidth key={id} startIcon={<WorkspaceIcon icon={Icon} />} sx={{justifyContent:"start",color:"text.primary"}} onClick={()=>go(id)}>{label}</Button>)}
          {!results.length && <Typography role="status">No hay módulos que coincidan.</Typography>}
        </DialogContent>
      </Dialog>
      <Box component="main" ref={main} sx={{flex:1,minHeight:0,minWidth:0,overflow:"auto",p:{xs:1.5,sm:2,md:3,lg:4},pb:"max(24px,env(safe-area-inset-bottom))"}}>
        <Box sx={{maxWidth:1680,mx:"auto",minWidth:0}}>
          {accessError && <Alert severity="error" action={<Button onClick={refresh}>Reintentar</Button>}>{accessError}</Alert>}
          {blocked ? (!accessError && <LinearProgress/>) : children(dark,view,go,access,refresh)}
        </Box>
      </Box>
    </Box>
  </Box>
}
