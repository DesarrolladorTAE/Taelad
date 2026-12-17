import PanelBrand from "../../../components/PanelBrand";
import { WorkspaceIcon } from "./WorkspaceUI";
import { Box, Button, Typography, Tooltip, TextField } from "@mui/material";
import { LuLayoutDashboard, LuChartColumn, LuBlocks, LuGift, LuUsers, LuWrench, LuMonitor, LuSettings, LuSearch } from "react-icons/lu";
import { useState } from "react";
import type { ResidencyMode } from "../../desarrollo/Access";
import { LuFolderOpen, LuCode, LuGraduationCap } from "react-icons/lu";

export const navigation = [
  { id: "dashboard", label: "Dashboard", icon: LuLayoutDashboard, group: "General" },
  { id: "metricas", label: "Métricas generales", icon: LuChartColumn, group: "General" },
  { id: "sistemas", label: "Sistemas", icon: LuBlocks, group: "Operaciones" },
  { id: "tea-te-da-mas", label: "TAE te da más", icon: LuGift, group: "Operaciones" },
  { id: "desarrollo", label: "Perfil y equipo", icon: LuCode, group: "Desarrollo" },
  { id: "residencias", label: "Residentes", icon: LuGraduationCap, group: "Desarrollo" },
  { id: "proyectos-residencia", label: "Proyectos", icon: LuFolderOpen, group: "Desarrollo" },
  { id: "comparativa", label: "Comparativa", icon: LuChartColumn, group: "Desarrollo" },
  { id: "config-evaluaciones", label: "Configuración de evaluaciones", shortLabel: "Evaluaciones", icon: LuSettings, group: "Desarrollo" },
  { id: "usuarios", label: "Usuarios", icon: LuUsers, group: "Administración" },
  { id: "tabla_services", label: "Servicios", icon: LuWrench, group: "Administración" },
  { id: "equipos", label: "Equipos", icon: LuMonitor, group: "Administración" },
  { id: "configuracion", label: "Configuración", icon: LuSettings, group: "Administración" },
];

const normalize = (s:string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
export const matches = (query:string, canView = false, residency?:ResidencyMode) => navigation
  .filter(item=>item.group!=="Desarrollo" || item.id==="desarrollo" || (residency && (item.id==="residencias" || residency!=="personal")))
  .map(item=>item.id==="residencias" && residency==="personal"?{...item,label:"Mi residencia"}:item)
  .filter(item=>(item.id!=="sistemas"||canView)&&normalize(item.label).includes(normalize(query)));
export const currentModule = (view:string) => navigation.find(item => item.id === view) ?? navigation[2];

type Props = {
  canView?: boolean;
  residency?: ResidencyMode;
  dark: boolean;
  compact: boolean;
  view: string;
  go: (id:string) => void;
  search: () => void;
};

export default function SideNav({dark,compact,view,go,search,canView,residency}:Props) {
  const [query,setQuery] = useState("");
  const items = matches(compact ? "" : query,canView,residency);
  return <Box component="nav" aria-label="Menú principal" sx={{height:"100%",boxSizing:"border-box",overflowY:"auto",p:1.5,pb:"max(16px,env(safe-area-inset-bottom))",bgcolor:"background.paper"}}>
    <Box sx={{mb:2.5}}><PanelBrand compact={compact}/></Box>
    {compact ? <Tooltip title="Buscar" placement="right"><Button aria-label="Buscar" sx={{minWidth:0,minHeight:44,width:"100%"}} onClick={search}><WorkspaceIcon icon={LuSearch}  size={18}/></Button></Tooltip> :
      <TextField fullWidth placeholder="Filtrar menú" type="search" inputProps={{"aria-label":"Filtrar menú"}}
        InputProps={{startAdornment:<WorkspaceIcon icon={LuSearch}  style={{marginRight:8}} size={18}/>}}
        value={query} onChange={e=>setQuery(e.target.value)}/>}
    {!(compact || items.length) && <Typography sx={{mt:2}}>Sin resultados</Typography>}
    {items.map(({id,label,shortLabel,icon:Icon,group},i,list)=>{
      const active = currentModule(view).id === id;
      return <Box key={id}>
        {group !== list[i-1]?.group && (compact ? <Box sx={{my:1.5,borderTop:1,borderColor:"divider"}}/> :
          <Typography sx={{mt:3,mb:1,px:1.5,fontSize:11,fontWeight:600,letterSpacing:1,textTransform:"uppercase",color:"text.secondary"}}>{group}</Typography>)}
        <Tooltip title={compact || shortLabel ? label : ""} placement="right">
          <Button fullWidth aria-label={label} aria-current={active ? "page":undefined} onClick={()=>{setQuery("");go(id)}}
            sx={{gap:1.5,mb:.5,px:1.5,minWidth:0,minHeight:44,textAlign:"left",lineHeight:1.35,overflowWrap:"anywhere","& svg":{flexShrink:0},justifyContent:compact?"center":"flex-start",
              fontWeight:active?600:450,color:active?"primary.main":"text.primary",bgcolor:active?"action.selected":"transparent"}}>
            <WorkspaceIcon icon={Icon}  size={19}/>{!compact && (shortLabel ?? label)}
          </Button>
        </Tooltip>
      </Box>
    })}
  </Box>
}
