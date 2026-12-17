import { DataTable } from "../ui/DataTable";
import { useToast } from "../ui/feedback";
import { useEffect, useState } from "react";
import {
  Box, Button, Chip, MenuItem, Paper, Snackbar, Stack, Tab, Tabs, TextField, Typography,
} from "@mui/material";
import { useNavigate } from "react-router-dom";
import { Access, failure, System, systems } from "../../../services/systems";
import { LuArrowUpRight, LuEye, LuPencil, LuTrash2, LuUndo2 } from "react-icons/lu";
import { AppIconButton } from "../ui/controls";
import { PageHeader, WorkspaceIcon } from "./WorkspaceUI";
import { Operation, PermissionsDialog, SystemDialog } from "./SystemDialogs";

function SystemIdentity({row}:{row:System}) {
  const [failed,setFailed] = useState(false);
  const logo = row.logo_url?.trim();
  const initials = row.name.trim().split(/\s+/).slice(0,2).map(word=>word[0]).join("").toUpperCase();
  return <Stack direction="row" alignItems="center" gap={1.5}>
    <Box sx={{width:54,height:54,flexShrink:0,display:"grid",placeItems:"center",
      bgcolor:logo&&!failed?"common.white":"action.selected",color:"primary.main",
      border:1,borderColor:"divider",borderRadius:2.5,fontSize:13,fontWeight:600}}>
      {logo&&!failed ?
        <img src={logo} alt={"Logo de "+row.name} width={46} height={46} loading="lazy"
          decoding="async" referrerPolicy="no-referrer" style={{objectFit:"contain"}} onError={()=>setFailed(true)}/> :
        <span aria-hidden>{initials}</span>}
    </Box>
    <Box minWidth={0}>
      <Typography fontWeight={700} variant="subtitle1" lineHeight={1.25}>{row.name}</Typography>
      <Typography color="text.secondary" variant="caption">{row.slug}</Typography>
    </Box>
  </Stack>;
}

type Props = {
  access?:Access;
  refresh?:()=>void;
  setView?:(view:string)=>void;
};

function destination(row:System) {
  const slug = row.slug.toLowerCase().replace(/[-_]/g,"");
  switch(slug) {
    case "mitienda": case "mitiendaenlineamx": case "mtelmx": case "mitiendaenlinea":
      return "mitienda-dashboard";
    case "clicmenu": return "clicmenu-inicio";
    case "taeconta": return "taeconta";
    case "telorecargo": return "telorecargo";
    case "elad": case "tae": case "tecnologiasadministrativaselad": return "elad-blog";
    default: return "";
  }
}

export default function Sistemas({access,refresh,setView}:Props) {
  const navigate = useNavigate();
  const rights = access?.permissions;
  const [query,setQuery] = useState({search:"",status:"",page:1,per_page:30,trash:false});
  const [rows,setRows] = useState<System[]>([]);
  const [total,setTotal] = useState(0);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState("");
  const [toast,setToast] = useState("");
  const [action,setAction] = useState<Operation|"permissions">();
  const [version,setVersion] = useState(0);


  useEffect(()=>{
    if (!rights?.view) return;
    const controller = new AbortController();
    const {page,per_page,search,status,trash} = query;
    setLoading(true);
    setRows([]);
    setError("");
    systems.list({page,per_page,search:search||undefined,status:status||undefined,trashed:trash?1:undefined},controller.signal)
      .then(({data,meta})=>{
        if (controller.signal.aborted) return;
        const last = Math.max(1,Math.ceil(meta.total/per_page));
        if (page>last) {
          setQuery(q=>({...q,page:last}));
          return;
        }
        setRows(data);
        setTotal(meta.total);
      }).catch(e=>{
        if (controller.signal.aborted) return;
        const problem = failure(e);
        setError(problem.message);
        if (problem.status===401 || problem.status===403) refresh?.();
      }).finally(()=>{if (!controller.signal.aborted) setLoading(false)});
    return ()=>controller.abort();
  },[query,version,rights?.view]);

  const notifications=useToast();
  if (!access || !rights?.view) return null;
  function open(target:string) {
    if (target==="taeconta") {
      sessionStorage.setItem("taeconta_cuentas_vigencia","todas");
      sessionStorage.removeItem("taeconta_cuentas_focus");
      navigate("/superadmin/systems/taeconta");
    } else if (target==="telorecargo") {
      navigate("/superadmin/telorecargo");
    } else {
      setView?.(target);
      navigate("/superadmin/");
    }
  }
  const dialogs = {
    canUpdate:rights.update,
    close:()=>setAction(undefined),
    denied:()=>refresh?.(),
    done:(message:string)=>{
      if(notifications) notifications.success(message); else setToast(message);
      setAction(undefined);
      if (action==="permissions") refresh?.();
      else setVersion(n=>n+1);
    },
  };
  return <>
    <PageHeader title="Sistemas" description="Consulta las plataformas registradas y sus datos de publicación."
      actions={<Stack direction="row" gap={1} flexWrap="wrap">
        {access.manage_permissions && <Button variant="outlined" onClick={()=>setAction("permissions")}>Permisos</Button>}
        {rights.create && !query.trash && <Button variant="contained" onClick={()=>setAction({kind:"create"})}>Nuevo sistema</Button>}
      </Stack>}/>
    <Paper variant="outlined" sx={{overflow:"hidden"}}>
      <Tabs value={Number(query.trash)} onChange={(_,v)=>setQuery({...query,page:1,trash:v===1})} aria-label="Vista del catálogo">
        <Tab label="Catálogo"/><Tab label="Papelera"/>
      </Tabs>
      <DataTable label="Sistemas registrados" rows={rows} id={row=>row.id} loading={loading} error={error}
        server={{...query,total,change:params=>setQuery(current=>({...current,...params}))}}
        searchLabel="Buscar sistemas" refresh={()=>setVersion(n=>n+1)} filtered={!!query.status}
        emptyText={query.trash?"La papelera está vacía.":"Aún no hay sistemas registrados."}
        filters={<TextField label="Estado" select value={query.status} sx={{minWidth:140,flex:{xs:"1 1 120px",sm:"0 1 160px"}}}
          onChange={e=>setQuery({...query,status:e.target.value,page:1})}>
          <MenuItem value="">Todos</MenuItem><MenuItem value="active">Activo</MenuItem><MenuItem value="inactive">Inactivo</MenuItem>
        </TextField>}
        columns={[]}
        card={(row,actions)=>(
          <Paper component="article" aria-label={row.name} variant="outlined" sx={{
            minWidth:0,display:"flex",flexDirection:"column",gap:2,p:2.25,borderRadius:3,
            overflowWrap:"anywhere",borderTop:"4px solid",
            borderTopColor:row.primary_color && /^#[0-9a-f]{6}$/i.test(row.primary_color)?row.primary_color:"primary.main",
            transition:"box-shadow .2s ease","&:hover, &:focus-within":{boxShadow:"0 5px 18px rgba(15,23,42,.10)"}
          }}>
            <Stack direction="row" gap={1} alignItems="flex-start" justifyContent="space-between" flexWrap="wrap">
              <SystemIdentity key={row.logo_url} row={row}/>
              <Chip size="small" variant="outlined" label={row.status==="active"?"Activo":"Inactivo"} color={row.status==="active"?"success":"default"}/>
            </Stack>
            <Typography variant="body2" color="text.secondary">{row.description||"Sin descripción"}</Typography>
            <Stack direction="row" alignItems="center" justifyContent="space-between" flexWrap="wrap" gap={1}
              sx={{mt:"auto",pt:1.5,borderTop:1,borderColor:"divider"}}>
              {actions}
            </Stack>
          </Paper>
        )}
        actions={row=>{
          const target=destination(row);
          const action = (label:string, icon:typeof LuEye, run:()=>void, danger=false) => (
            <AppIconButton size="sm" aria-label={label+" "+row.name} onClick={run}
              sx={{color:"text.secondary","&:hover, &:focus-visible":{
                color:danger?"error.main":"primary.main",bgcolor:danger?"action.hover":"action.selected"
              }}}>
              <WorkspaceIcon icon={icon} size={17} aria-hidden/>
            </AppIconButton>
          );
          if(query.trash) return rights.restore ? <Button aria-label={"Restaurar "+row.name} startIcon={<WorkspaceIcon icon={LuUndo2}/>} onClick={()=>setAction({kind:"restore",row})}>Restaurar</Button> : "En papelera";
          return <>
            <Button size="small" variant="outlined" aria-label={"Ver detalle de "+row.name} onClick={()=>setAction({kind:"view",row})}>Ver detalle</Button>
            <Stack direction="row" gap={.5} alignItems="center" flexWrap="wrap">
            {setView && target && <Button size="small" variant="contained" aria-label={"Abrir "+row.name} endIcon={<WorkspaceIcon icon={LuArrowUpRight} size={16}/>} onClick={()=>open(target)}>Abrir</Button>}
            {rights.update && action("Editar",LuPencil,()=>setAction({kind:"update",row}))}
            {rights.delete && action("Eliminar",LuTrash2,()=>setAction({kind:"delete",row}),true)}
          </Stack></>;
        }}/>
    </Paper>
    {action==="permissions" ? access.manage_permissions && <PermissionsDialog {...dialogs}/> :
      action && rights[action.kind] && <SystemDialog action={action} {...dialogs}/>}
    <Snackbar open={!!toast} autoHideDuration={3500} onClose={()=>setToast("")} message={toast}/>
  </>;
}
