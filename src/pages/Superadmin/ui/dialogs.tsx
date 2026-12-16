import { createContext, ReactNode, useContext, useEffect, useId, useMemo, useRef, useState } from "react";
import { Alert, Box, Dialog, DialogActions, DialogContent, DialogTitle, LinearProgress, Stack, TextField, Typography } from "@mui/material";
import { LuCircleCheck, LuCircleHelp, LuCircleX, LuFilePen, LuInfo, LuLock, LuPause, LuRefreshCw, LuTrash2, LuTriangleAlert, LuWifiOff, LuX } from "react-icons/lu";
import { WorkspaceIcon } from "../components/WorkspaceUI";
import { AppButton, AppIconButton } from "./controls";

export const widths = {xs:360,sm:420,md:560,lg:720,xl:960,xxl:1200,fullscreen:"100%"};
export const presets = {
  info:[LuInfo,"info","Entendido"],success:[LuCircleCheck,"success","Aceptar"],
  warning:[LuTriangleAlert,"warning","Entendido"],error:[LuCircleX,"error","Cerrar"],
  question:[LuCircleHelp,"info","Sí"],confirm:[LuCircleCheck,"info","Confirmar"],
  delete:[LuTrash2,"error","Eliminar"],criticalDelete:[LuTrash2,"error","Eliminar definitivamente"],
  suspend:[LuPause,"warning","Suspender"],activate:[LuCircleCheck,"success","Activar"],
  form:[LuFilePen,"info","Guardar"],processing:[LuRefreshCw,"info","Procesando"],
  progress:[LuRefreshCw,"info","En curso"],sessionExpired:[LuLock,"warning","Iniciar sesión"],
  permission:[LuLock,"warning","Entendido"],connection:[LuWifiOff,"error","Reintentar"],
  unsavedChanges:[LuTriangleAlert,"warning","Descartar cambios"],
} as const;
type Kind=keyof typeof presets;
export type Outcome="confirm"|"cancel"|"close";
type Options={
  title:string;description?:ReactNode;children?:ReactNode;footer?:ReactNode;icon?:ReactNode;
  size?:keyof typeof widths;busy?:boolean;closable?:boolean;dirty?:boolean;progress?:number;
  confirmLabel?:string;confirmDisabled?:boolean;phrase?:string;onConfirm?:()=>void|Promise<void>;formId?:string;
};
type Props=Options & {kind?:Kind;open?:boolean;onClose:(result:Outcome)=>void};

export function AppDialog({title,description,children,footer,icon,size="md",kind="info",open=true,
  onClose,closable=true,busy,dirty,progress,confirmLabel,confirmDisabled,phrase="ELIMINAR",onConfirm,formId}:Props) {
  const [typed,setTyped]=useState("");
  const [discard,setDiscard]=useState(false);
  const [waiting,setWaiting]=useState(false);
  const [failed,setFailed]=useState(false);
  const lock=useRef(false);
  const id=useId();
  const [Icon,tone,label]=presets[kind];
  const running=busy||waiting;
  const processing=kind==="processing"||kind==="progress";
  const danger=kind==="delete"||kind==="criticalDelete"||kind==="unsavedChanges";
  const cancelable= !["info","success","warning","error","permission"].includes(kind);
  const full=size==="fullscreen";
  useEffect(()=>{if(!open){setTyped("");setDiscard(false);setFailed(false)}},[open]);
  function leave(result:Outcome) {
    if(running || processing || lock.current) return;
    if(discard) return setDiscard(false);
    if(dirty) return setDiscard(true);
    onClose(result);
  }
  async function accept() {
    if(lock.current || running || (kind==="criticalDelete" && typed!==phrase)) return;
    lock.current=true;
    setWaiting(true);
    setFailed(false);
    try { await onConfirm?.(); onClose("confirm") }
    catch { setFailed(true) }
    finally {lock.current=false;setWaiting(false)}
  }
  return <Dialog open={open} maxWidth={false} fullScreen={full} scroll="paper"
    TransitionProps={{onEntered:()=>{
      const heading=document.getElementById(id);
      if (!heading?.closest('[role="dialog"]')?.contains(document.activeElement)) heading?.focus({preventScroll:true});
    }}}
    transitionDuration={{enter:200,exit:150}} aria-labelledby={id} aria-describedby={description?id+"-help":undefined}
    onClose={()=>{if(closable)leave("close")}}
    onKeyDown={e=>{if(e.key==="Enter" && (danger||discard) && !(e.target as HTMLElement).closest("button:not(.MuiButton-containedError)"))e.preventDefault()}}
    BackdropProps={{sx:{bgcolor:"rgba(0,0,0,.4)"}}}
    PaperProps={{sx:{"&&":{borderRadius:full?0:"16px",m:full?0:{xs:1.5,sm:3},width:full?"100%":"calc(100% - 24px)",
      maxWidth:widths[size],maxHeight:full?"100dvh":"90dvh",overflow:"hidden",overflowWrap:"anywhere"}}}}>
    <DialogTitle id={id+"-header"} component="div" sx={{display:"flex",alignItems:"center",gap:1.5,p:{xs:2,sm:3},"@media(max-height:480px)":{py:1,px:2,"& .dialog-icon":{display:"none"}}}}>
      {icon!==false && <Box className="dialog-icon" sx={{display:"grid",placeItems:"center",width:44,height:44,flexShrink:0,borderRadius:3,
        color:tone+".main",bgcolor:"action.hover"}}>{icon??<WorkspaceIcon icon={Icon} size={22}/>}</Box>}
      <Box flex={1} minWidth={0}>
        <Typography id={id} tabIndex={-1} component="h2" variant="h6">{title}</Typography>
        {description && <Typography id={id+"-help"} component="div" color="text.secondary">{description}</Typography>}
      </Box>
      {closable&&!processing&&<AppIconButton aria-label="Cerrar diálogo" disabled={running} onClick={()=>leave("close")}><WorkspaceIcon icon={LuX} size={18}/></AppIconButton>}
    </DialogTitle>
    <DialogContent sx={{px:{xs:2,sm:3},pb:2,overflowY:"auto",minHeight:0}}>
      {children}
      {processing && <LinearProgress aria-label={title} variant={progress===undefined?"indeterminate":"determinate"} value={progress}/>}
      {kind==="criticalDelete" && <TextField fullWidth sx={{mt:2}} label={"Escribe "+phrase} disabled={running} value={typed} onChange={e=>setTyped(e.target.value)}/>}
      {failed && <Alert severity="error">No se pudo completar la operación. Vuelve a intentarlo.</Alert>}
    </DialogContent>
    {!processing && footer!==null && <DialogActions disableSpacing sx={{gap:1,flexWrap:"wrap",maxHeight:"45dvh",overflowY:"auto","@media(max-height:480px)":{py:1,px:2}}}>
      {discard ? <Stack gap={1} width="100%">
        <Alert severity="warning">Hay cambios sin guardar. ¿Quieres descartarlos?</Alert>
        <Stack direction="row" flexWrap="wrap" gap={1} justifyContent="end">
          <AppButton variant="outline" onClick={()=>setDiscard(false)}>Seguir editando</AppButton>
          <AppButton variant="destructive" onClick={()=>onClose("cancel")}>Descartar cambios</AppButton>
        </Stack>
      </Stack> : footer ?? <>
        {cancelable && <AppButton variant="outline" disabled={running} onClick={()=>leave("cancel")}>Cancelar</AppButton>}
        <AppButton variant={danger?"destructive":"primary"} loading={running} disabled={confirmDisabled||(kind==="criticalDelete"&&typed!==phrase)}
          form={formId} type={formId?"submit":"button"} onClick={formId?undefined:accept}>{confirmLabel??label}</AppButton>
      </>}
    </DialogActions>}
  </Dialog>;
}

const variant=(kind:Kind)=>(props:Omit<Props,"kind">)=><AppDialog {...props} kind={kind}/>;
export const InfoDialog=variant("info"), SuccessDialog=variant("success"), WarningDialog=variant("warning"),
  ErrorDialog=variant("error"), QuestionDialog=variant("question"), ConfirmDialog=variant("confirm"),
  DeleteDialog=variant("delete"), CriticalDeleteDialog=variant("criticalDelete"), SuspendDialog=variant("suspend"),
  ActivateDialog=variant("activate"), FormDialog=variant("form"), ProcessingDialog=variant("processing"),
  ProgressDialog=variant("progress"), SessionExpiredDialog=variant("sessionExpired"), PermissionDialog=variant("permission"),
  ConnectionDialog=variant("connection"), UnsavedChangesDialog=variant("unsavedChanges");

type Service=Record<Kind,(options:Options)=>Promise<Outcome>> & {close:()=>void};
const DialogContext=createContext<Service|null>(null);
export function useDialog(){
  const api=useContext(DialogContext);
  if (!api) throw Error("DialogProvider requerido");
  return api;
}
type Request={kind:Kind;options:Options;finish:(value:Outcome)=>void;result:Promise<Outcome>};
export function DialogProvider({children}:{children:ReactNode}) {
  const queue=useRef<Request[]>([]);
  const [current,setCurrent]=useState<Request>();
  const api=useMemo(()=>{
    const service={} as Service;
    for(const kind of Object.keys(presets) as Kind[]) service[kind]=(options)=>{
      const duplicate=queue.current.find(r=>r.kind===kind && r.options.title===options.title && r.options.description===options.description && r.options.onConfirm===options.onConfirm);
      if(duplicate)return duplicate.result;
      let finish!:(value:Outcome)=>void;
      const result=new Promise<Outcome>(resolve=>{finish=resolve});
      queue.current.push({kind,options,finish,result});
      setCurrent(queue.current[0]);
      return result;
    };
    service.close=()=>finish("close");
    return service;
  },[]);
  function finish(value:Outcome){
    queue.current.shift()?.finish(value);
    setCurrent(queue.current[0]);
  }
  useEffect(()=>()=>queue.current.splice(0).forEach(r=>r.finish("close")),[]);
  return <DialogContext.Provider value={api}>{children}
    {current && <AppDialog key={current.kind+current.options.title} {...current.options} kind={current.kind} onClose={result=>{if(queue.current[0]===current)finish(result)}}/>}
  </DialogContext.Provider>;
}
