import { createContext, ReactNode, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Alert, AlertProps, AlertTitle, Button, CircularProgress, Fade, Skeleton, Stack, Typography } from "@mui/material";
import { LuInbox, LuSearch, LuCircleAlert, LuLock, LuWifiOff, LuWrench, LuLoader } from "react-icons/lu";
import { WorkspaceIcon } from "../components/WorkspaceUI";

export function AppAlert({tone="info",title,children,...props}:Omit<AlertProps,"title"> & {title?:ReactNode;tone?:"neutral"|NonNullable<AlertProps["severity"]>}) {
  return <Alert severity={tone==="neutral"?"info":tone} role={tone==="error"?"alert":"status"}
    sx={tone==="neutral"?{color:"text.primary",bgcolor:"background.paper",border:1,borderColor:"divider"}:{}} {...props}>
    {title && <AlertTitle>{title}</AlertTitle>}{children}
  </Alert>;
}
const states={
  empty:[LuInbox,"Sin registros"],results:[LuSearch,"Sin resultados"],error:[LuCircleAlert,"No se pudo cargar la información"],
  permission:[LuLock,"Acceso restringido"],offline:[LuWifiOff,"Sin conexión"],maintenance:[LuWrench,"En mantenimiento"],loading:[LuLoader,"Cargando…"],
} as const;
const state=(kind:keyof typeof states)=>({title,description,action}:{title?:string;description?:ReactNode;action?:ReactNode})=>{
  const [Icon,label]=states[kind];
  return <Stack alignItems="center" textAlign="center" gap={1} p={3} role={kind==="error"?"alert":"status"}>
    <WorkspaceIcon icon={Icon} size={32}/><Typography variant="h6">{title??label}</Typography>
    <Typography component="div" color="text.secondary">{description}</Typography>{action}
  </Stack>;
};
export const EmptyState=state("empty"), NoResultsState=state("results"), ErrorState=state("error"),
  PermissionState=state("permission"),OfflineState=state("offline"),MaintenanceState=state("maintenance"),LoadingState=state("loading");
const skeleton=(height:number,count:number)=>()=> <Stack role="status" aria-label="Cargando" gap={1} p={2}>
  {Array.from({length:count},(_,i)=><Skeleton key={i} height={height} variant="rounded"/>)}
</Stack>;
export const TableSkeleton=skeleton(52,5),FormSkeleton=skeleton(42,4),CardSkeleton=skeleton(128,1),PageSkeleton=skeleton(150,3);

const durations={success:3000,info:4000,warning:5500,error:7000,loading:0};
type Tone=keyof typeof durations;
type Note={id:number;tone:Tone;text:string;persistent?:boolean;action?:{label:string;run:()=>void}};
type Extra=Pick<Note,"persistent"|"action">;
function Notice({note,close}:{note:Note;close:()=>void}){
  const [paused,setPaused]=useState(false);
  const callback=useRef(close);
  callback.current=close;
  useEffect(()=>{
    const duration=durations[note.tone];
    if(paused||!duration||note.persistent)return;
    const timer=setTimeout(()=>callback.current(),duration);
    return ()=>clearTimeout(timer);
  },[paused,note]);
  return <Fade in appear timeout={200}><div onMouseEnter={()=>setPaused(true)} onMouseLeave={()=>setPaused(false)}
    onFocus={()=>setPaused(true)} onBlur={()=>setPaused(false)}>
    <AppAlert tone={note.tone==="loading"?"info":note.tone} onClose={close}
      icon={note.tone==="loading"?<CircularProgress size={18}/>:undefined}
      sx={{boxShadow:2,overflowWrap:"anywhere","& .MuiAlert-message":{minWidth:0}}}>
      {note.text} {note.action && <Button onClick={()=>{note.action?.run();close()}}>{note.action.label}</Button>}
    </AppAlert>
  </div></Fade>;
}
function createToast(set:React.Dispatch<React.SetStateAction<Note[]>>) {
  let next=0;
  const push=(tone:Tone)=>(text:string,extra?:Extra)=>{
    const id=++next;
    set(list=>[...list.filter(n=>n.text!==text||n.tone!==tone),{id,tone,text,...extra}]);
    return id;
  };
  const update=(id:number,tone:Tone,text:string)=>set(list=>list.map(n=>n.id===id?{id,tone,text}:n));
  return {success:push("success"),error:push("error"),info:push("info"),warning:push("warning"),loading:push("loading"),update,
    close:(id:number)=>set(list=>list.filter(n=>n.id!==id)),
    undo:(text:string,run:()=>void)=>push("info")(text,{action:{label:"Deshacer",run}}),
    async promise<T>(job:Promise<T>,messages:{loading:string;success:string;error:string}){
      const id=push("loading")(messages.loading);
      try {const result=await job;update(id,"success",messages.success);return result}
      catch(e){update(id,"error",messages.error);throw e}
    }};
}
const ToastContext=createContext<ReturnType<typeof createToast>|null>(null);
export const useToast=()=>useContext(ToastContext);
export function ToastProvider({children}:{children:ReactNode}){
  const [notes,set]=useState<Note[]>([]);
  const toast=useMemo(()=>createToast(set),[]);
  return <ToastContext.Provider value={toast}>{children}
    <NotificationCenter>
      {notes.slice(0,3).map(n=><Notice key={n.id} note={n} close={()=>toast.close(n.id)}/>)}
    </NotificationCenter>
  </ToastContext.Provider>;
}

export function NotificationCenter({children}:{children:ReactNode}){
  return <Stack gap={1} role="region" aria-label="Notificaciones" sx={{position:"fixed",zIndex:"snackbar",bottom:"max(16px,env(safe-area-inset-bottom))",right:16,width:"min(360px, calc(100vw - 32px))",maxHeight:"85dvh",overflowY:"auto"}}>
    {children}
  </Stack>;
}
