import RichTextEditor from "../components/Blogs/BlogRichTextEditor";
import { useState } from "react";
import { AccordionDetails, AccordionSummary, Box, Button, Card, CardContent, Checkbox, Chip, CssBaseline, FormControlLabel, MenuItem, Radio, Stack, Tab, ThemeProvider, ToggleButton, Typography } from "@mui/material";
import { workspaceTheme } from "../workspaceTheme";
import { AppDrawer, MetricCard, PageHeader } from "../components/WorkspaceUI";
import { AppDialog, DialogProvider, presets, useDialog, widths } from "./dialogs";
import { ActionMenu, AppButton, AppTabs, AppAccordion, SegmentedControl, StatusBadge, AppAvatar, AvatarGroup, Pagination, variants, heights } from "./controls";
import * as Fields from "./forms";
import * as Feedback from "./feedback";
import { DataTable } from "./DataTable";

const samples=Array.from({length:34},(_,index)=>({id:index+1,name:"Muestra "+(index+1),value:(index+1)*10}));
const options=["Uno","Dos","Tres"];
const load=async(text:string)=>options.filter(option=>option.toLowerCase().includes(text.toLowerCase()));
export default function Playground(){
  const [dark,setDark]=useState(false);
  return <ThemeProvider theme={workspaceTheme(dark)}><CssBaseline/>
    <Feedback.ToastProvider><DialogProvider><Examples toggle={()=>setDark(!dark)}/></DialogProvider></Feedback.ToastProvider>
  </ThemeProvider>;
}
function Examples({toggle}:{toggle:()=>void}){
  const dialog=useDialog();
  const toast=Feedback.useToast()!;
  const [tab,setTab]=useState(0);
  const [width,setWidth]=useState<keyof typeof widths>("md");
  const [drawer,setDrawer]=useState<360|480|560|720>();
  const [segment,setSegment]=useState("Uno");
  const [html,setHtml]=useState("");
  const [image,setImage]=useState<File>();
  const [note,setNote]=useState("");
  const [filter,setFilter]=useState(false);
  const [dirty,setDirty]=useState(false);
  const [form,setForm]=useState(false);
  const [wait,setWait]=useState(false);
  const notify=()=>toast.info("Acción de demostración");
  return <Stack gap={3} sx={{p:{xs:2,md:4},maxWidth:1200,mx:"auto",minWidth:0}}>
    <PageHeader title="Component Showcase" description="Entorno local · Ejemplos sin datos de clientes"
      actions={<Button variant="outlined" onClick={toggle}>Cambiar tema</Button>}/>
    <AppTabs value={tab} onChange={(_,v)=>setTab(v)} aria-label="Ejemplos">
      {["Controles","Formularios","Diálogos","Tablas","Avisos y estados"].map(t=><Tab key={t} label={t}/>)}
    </AppTabs>
    {tab===0&&<>
      <FormControlLabel control={<Checkbox checked={wait} onChange={()=>setWait(!wait)}/>} label="En proceso"/>
      {variants.map(v=><Stack key={v} flexWrap="wrap" direction="row" gap={1} alignItems="center">
        {(Object.keys(heights) as (keyof typeof heights)[]).map(size=><AppButton key={size} size={size} variant={v} loading={wait} onClick={notify}>{v} · {size}</AppButton>)}
        <AppButton disabled variant={v}>Deshabilitado</AppButton>
      </Stack>)}
      <MetricCard title="Elementos de prueba" value={samples.length} icon={<StatusBadge label="Local"/>}/>
      <Stack direction="row" gap={2} flexWrap="wrap">
        <SegmentedControl exclusive value={segment} onChange={(_,v)=>v&&setSegment(v)}>{options.map(o=><ToggleButton value={o} key={o}>{o}</ToggleButton>)}</SegmentedControl>
        <AvatarGroup><AppAvatar>A</AppAvatar><AppAvatar>B</AppAvatar></AvatarGroup>
        <ActionMenu actions={[{label:"Probar",run:notify}]}/>
      </Stack>
      <AppAccordion><AccordionSummary>Sección plegable</AccordionSummary><AccordionDetails>{segment}</AccordionDetails></AppAccordion>
      <Pagination count={5}/>
    </>}
    {tab===1&&<Card><CardContent>
      <Fields.FormSection title="Entradas" description="Tamaños, estados y selección">
        <Fields.TextInput label="Compacto" scale="compact"/><Fields.TextInput label="Grande" scale="large"/>
        <Fields.TextInput label="Validado" validated defaultValue="Disponible"/><Fields.TextInput label="Cargando" loading/>
        <Fields.TextInput label="Solo lectura" readOnly value="Local"/><Fields.TextInput label="Inválido" error helperText="Revisa el valor"/>
        <Fields.NumberInput label="Cantidad"/><Fields.CurrencyInput label="Importe"/>
        <Fields.EmailInput label="Correo"/><Fields.PhoneInput label="Teléfono"/><Fields.PasswordInput label="Contraseña"/><Fields.OTPInput label="Código"/>
        <Fields.SearchInput label="Buscar"/><Fields.Textarea label="Notas"/>
        <Fields.MultiSelect label="Opciones">{options.map(o=><MenuItem key={o} value={o}>{o}</MenuItem>)}</Fields.MultiSelect>
        <Fields.FormField select label="Opción" defaultValue="Uno">{options.map(o=><MenuItem key={o} value={o}>{o}</MenuItem>)}</Fields.FormField>
        <Fields.AsyncAutocomplete load={load} label="Buscar opción" onChange={v=>setNote(v??"")}/>
        <Fields.TimePicker label="Hora"/><Fields.DateRangePicker start={{}} end={{}}/>
        <Fields.RadioGroup>{options.map(o=><FormControlLabel key={o} control={<Radio/>} label={o} value={o}/>)}</Fields.RadioGroup>
        <FormControlLabel control={<Fields.Switch/>} label="Activar"/>
        <Fields.ImageUpload file={image} onFile={setImage} onValidation={setNote}/>
      </Fields.FormSection>
      <Typography>{note}</Typography>
      <RichTextEditor value={html} onChange={setHtml}/>
    </CardContent></Card>}
    {tab===2&&<>
      <Fields.FormField select value={width} label="Ancho" onChange={e=>setWidth(e.target.value as keyof typeof widths)}>
        {Object.keys(widths).map(w=><MenuItem key={w} value={w}>{w}</MenuItem>)}
      </Fields.FormField>
      <Stack direction="row" gap={1} flexWrap="wrap">
        {(Object.keys(presets) as (keyof typeof presets)[]).map(k=><Button variant="outlined" key={k} onClick={()=>{
          if(k==="form"){setForm(true);return}
          const result=dialog[k]({title:k,description:"Operación de ejemplo sin efectos externos.",size:width,progress:k==="progress"?60:undefined});
          if(k==="processing"||k==="progress")window.setTimeout(dialog.close,1800);
          result.then(setNote);
        }}>{k}</Button>)}
      </Stack>
      <Typography>{note}</Typography>
      <Stack direction="row" gap={1} flexWrap="wrap">{([360,480,560,720] as const).map(w=><Button key={w} onClick={()=>setDrawer(w)}>Panel {w}</Button>)}</Stack>
      <AppDrawer open={!!drawer} width={drawer} label="Prueba" onClose={()=>setDrawer(undefined)}><Box p={3}><Button onClick={()=>setDrawer(undefined)}>Cerrar panel</Button></Box></AppDrawer>
      <AppDialog kind="form" open={form} title="Formulario" size={width} dirty={dirty} onClose={()=>{setForm(false);setDirty(false)}}>
        <Box pt={1}><Fields.FormField label="Texto de ejemplo" onChange={()=>setDirty(true)}/></Box>
      </AppDialog>
    </>}
    {tab===3&&<Card><DataTable label="Ejemplos locales" rows={samples} id={r=>r.id}
      advanced={<FormControlLabel label="Importes desde 100" control={<Checkbox checked={filter} onChange={()=>setFilter(!filter)}/>}/>}
      filter={r=>!filter||r.value>=100} filtered={filter}
      columns={[{key:"name",label:"Elemento",value:r=>r.name,render:r=>r.name,fixed:true},
        {key:"value",label:"Importe",value:r=>r.value,render:r=>"$"+r.value,align:"right"}]}
      expand={r=>"Referencia "+r.id} bulk={items=><Chip label={items.length+" seleccionados"}/>}
      actions={r=><ActionMenu actions={[{label:"Ver",run:()=>toast.info(r.name)}]}/>}/></Card>}
    {tab===4&&<>
      {(["info","success","warning","error","neutral"] as const).map(t=><Feedback.AppAlert key={t} title={t} tone={t}
        action={<Button onClick={()=>toast[t==="neutral"?"info":t]("Aviso "+t)}>Probar aviso</Button>}>Mensaje de demostración.</Feedback.AppAlert>)}
      <Button onClick={()=>toast.promise(new Promise(r=>setTimeout(r,1500)),{loading:"Procesando",success:"Listo",error:"Falló"})}>Probar procesamiento</Button>
      <Button onClick={()=>toast.undo("Acción local",notify)}>Probar deshacer</Button>
      <Feedback.EmptyState/><Feedback.NoResultsState/><Feedback.ErrorState/><Feedback.OfflineState/><Feedback.PermissionState/>
      <Feedback.MaintenanceState/><Feedback.LoadingState/><Feedback.FormSkeleton/><Feedback.CardSkeleton/><Feedback.PageSkeleton/><Feedback.TableSkeleton/>
    </>}
  </Stack>;
}
