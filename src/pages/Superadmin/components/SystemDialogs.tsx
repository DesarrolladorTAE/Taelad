import { useEffect, useState } from "react";
import { Alert, Button, Checkbox, FormControlLabel, LinearProgress, MenuItem, Stack, TextField, Typography } from "@mui/material";
import { Access, failure, Fields, labels, Permission, System, systems } from "../../../services/systems";
import { AppDialog } from "../ui/dialogs";
import { FormGrid, FormField, FilePreview, ImageUpload } from "../ui/forms";
import { Box, Link } from "@mui/material";

function webUrl(value?:string|null){
  if(!value)return undefined;
  try {
    const url=new URL(value);
    return ["http:","https:"].includes(url.protocol)?url.href:undefined;
  }catch{return undefined}
}

export type Operation = { kind:"create" } | { kind:"view"|"update"|"delete"|"restore"; row:System };
type Props = {
  canUpdate?:boolean;
  close:()=>void;
  done:(message:string)=>void;
  denied:()=>void;
};
const names = {
  name:"Nombre", slug:"Slug", description:"Descripción", status:"Estado",
  public_url:"URL pública", logo_path:"Ruta o URL HTTPS del logo",
  primary_color:"Color principal", blogs_limit:"Límite de blogs",
};
const keys = Object.keys(names) as (keyof Fields)[];
const titles = {create:"Nuevo sistema",view:"Detalle del sistema",update:"Editar sistema",delete:"Enviar a la papelera",restore:"Restaurar sistema"};

export function SystemDialog({action,close,done,denied,canUpdate}:Props & {action:Operation}) {
  const {kind} = action;
  const [file,setFile]=useState<File>();
  const [fileError,setFileError]=useState("");
  const [checking,setChecking]=useState(false);
  const [dirty,setDirty]=useState(false);
  const [unlink,setUnlink]=useState(false);
  const id = "row" in action ? action.row.id : undefined;
  const [record,setRecord] = useState<System>();
  const [error,setError] = useState<ReturnType<typeof failure>>();
  const [busy,setBusy] = useState(false);
  const [loading,setLoading] = useState(kind==="view" || kind==="update");
  const [slug,setSlug] = useState("");
  useEffect(()=>{
    if (!id || (kind!=="view" && kind!=="update")) return;
    const controller = new AbortController();
    systems.detail(id,controller.signal).then(row=>{
      if (!controller.signal.aborted) {
        setRecord(row);
        setSlug(row.slug);
      }
    }).catch(e=>{
      if (controller.signal.aborted) return;
      setError(failure(e));
      if ([401,403].includes(failure(e).status ?? 0)) denied();
    }).finally(()=>{if (!controller.signal.aborted) setLoading(false)});
    return ()=>controller.abort();
  },[id,kind]);

  async function submit(body:Partial<Fields> = {}) {
    if (busy || checking || fileError) return;
    setBusy(true);
    setError(undefined);
    try {
      if (kind==="delete" && id) await systems.remove(id);
      else if (kind==="restore" && id) await systems.restore(id);
      else if (unlink && id && canUpdate) await systems.unlinkLogo(id);
      else await systems.save(body,id,file);
      done(unlink?"Logotipo desvinculado.":kind==="delete" ? "Sistema enviado a la papelera." : kind==="restore" ? "Sistema restaurado." : "Sistema guardado.");
    } catch(e) {
      setError(failure(e));
      if ([401,403].includes(failure(e).status ?? 0)) denied();
    } finally { setBusy(false) }
  }
  const warning = error && <Alert severity="error" sx={{mb:2}}>{error.message}</Alert>;
  if (action.kind==="delete" || action.kind==="restore") return (
    <AppDialog kind={action.kind==="delete"?"delete":"activate"} title={titles[kind]} size="sm" busy={busy}
      onClose={result=>{if(result!=="confirm")close()}} onConfirm={()=>submit()} confirmLabel={titles[kind]}>
        <Typography mb={1}>{action.row.name}</Typography>
        {kind==="delete" ? "Se conservarán los blogs, pero podrían dejar de ser visibles al público." : "El registro volverá al catálogo."}
        {warning}
    </AppDialog>
  );
  if (unlink && record && canUpdate) return <AppDialog kind="delete" title="Desvincular logotipo" size="sm"
    busy={busy} onClose={result=>{if(result!=="confirm"){setUnlink(false);setError(undefined)}}}
    onConfirm={()=>submit()} confirmLabel="Desvincular">
    Se quitará el logotipo de {record.name}. Los archivos externos se conservarán.
    {warning}
  </AppDialog>;
  const editing=kind==="create" || (kind==="update" && !!record);
  const site=webUrl(record?.public_url);
  return (
    <AppDialog kind={editing?"form":"info"} title={titles[kind]} size={editing?"lg":"md"}
      description={editing?"Los campos con asterisco son obligatorios.":record?.name}
      busy={busy||checking} confirmDisabled={!!fileError} dirty={dirty} formId={editing?"system-fields":undefined}
      confirmLabel={editing?"Guardar":"Cerrar"} onClose={()=>close()}>
        {loading && <LinearProgress/>}
        {warning}
        {kind==="view" && record && <Stack spacing={1.5} sx={{overflowWrap:"anywhere"}}>
          {record.logo_url && <Stack direction="row" gap={1} alignItems="center" flexWrap="wrap">
            <FilePreview src={record.logo_url} alt={"Logo de "+record.name}/>
            {canUpdate && <Button color="error" disabled={busy} onClick={()=>setUnlink(true)}>Desvincular logotipo</Button>}
          </Stack>}
          <FormGrid>
          {keys.map(key=><div key={key}>
            <Typography variant="body2" color="text.secondary">{names[key]}</Typography>
            {key==="public_url" && site ? <Link href={site} target="_blank" rel="noopener noreferrer">{site}</Link> : key==="status" ? (record.status==="active"?"Activo":"Inactivo") :
              key==="blogs_limit" && record[key]===0 ? "Sin límite" : record[key] ?? "—"}
          </div>)}
          </FormGrid>
          <Typography>Blogs registrados · {record.blogs_count ?? "—"}</Typography>
        </Stack>}
        {(kind==="create" || (kind==="update" && record)) &&
          <Box component="form" onChange={()=>setDirty(true)} id="system-fields" onSubmit={event=>{
            event.preventDefault();
            const values = new FormData(event.currentTarget);
            const body:Partial<Fields> = {};
            for (const key of keys) {
              const value = String(values.get(key) ?? "").trim();
              if (key==="logo_path" && file) continue;
              if (record && value === String(record[key] ?? "")) continue;
              if (!value && (!record || key==="slug" || key==="blogs_limit")) continue;
              Object.assign(body,{[key]:key==="blogs_limit"?Number(value):value || null});
            }
            if (!file && !Object.keys(body).length) return close();
            submit(body);
          }}>
            <FormGrid>
            {keys.map(key=>{
              const message = error?.errors[key]?.[0];
              return <FormField key={key} name={key} label={names[key]} disabled={busy || (key==="logo_path" && !!file)}
                sx={{gridColumn:["description","logo_path","public_url"].includes(key)?"1 / -":"auto"}}
                autoFocus={key==="name"} required={key==="name" || (key==="blogs_limit" && !!record)}
                defaultValue={record?.[key] ?? (key==="status"?"active":"")}
                multiline={key==="description"} minRows={key==="description"?3:undefined}
                type={key==="blogs_limit"?"number":key==="public_url"?"url":"text"}
                inputProps={key==="blogs_limit"?{min:0,max:65535,step:1}:key==="name"?{pattern:".*\\S.*"}:key==="public_url"?{pattern:"https?://.+",title:"Usa HTTP o HTTPS."}:{}}
                onChange={e=>{setDirty(true);if(key==="slug")setSlug(e.target.value)}}
                select={key==="status"} error={!!message}
                helperText={message || (key==="blogs_limit"?"0 indica que no hay límite.":key==="slug"&&!record?"Déjalo vacío para generarlo a partir del nombre.":undefined)}>
                {key==="status" ? [<MenuItem key="active" value="active">Activo</MenuItem>,<MenuItem key="inactive" value="inactive">Inactivo</MenuItem>] : null}
              </FormField>;
            })}
            </FormGrid>
            <Stack mt={2} gap={1}>
              {record?.logo_url && !file && <FilePreview src={record.logo_url} alt="Logotipo actual"/>}
              <ImageUpload disabled={busy} file={file} onFile={value=>{setFile(value);setDirty(true)}}
                onValidation={(message,pending)=>{setFileError(message);setChecking(pending)}}/>
              {fileError && <Alert severity="error">{fileError}<Button onClick={()=>setFileError("")}>Descartar</Button></Alert>}
              {file && <Typography variant="caption">Se usará el archivo en lugar de la ruta.</Typography>}
            </Stack>
            {record && slug.trim() && slug.trim()!==record.slug &&
              <Alert severity="warning">Cambiar el slug puede invalidar los enlaces anteriores.</Alert>}
          </Box>}
    </AppDialog>
  );
}

const flags = Object.keys(labels) as Permission[];
export function PermissionsDialog({close,done,denied}:Props) {
  const [user,setUser] = useState("");
  const [target,setTarget] = useState<Access>();
  const [selected,setSelected] = useState<Permission[]>([]);
  const [busy,setBusy] = useState(false);
  const [modified,setModified]=useState(false);
  const [message,setMessage] = useState("");
  async function run(save:boolean) {
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      if (save && target) {
        await systems.grant(target.user_id,selected);
        done("Permisos guardados.");
      } else {
        setModified(false);
        setTarget(undefined);
        const data = await systems.access(Number(user));
        setTarget(data);
        setSelected(flags.filter(key=>data.permissions[key]));
      }
    } catch(e) {
      setMessage(failure(e).message);
      if ([401,403].includes(failure(e).status ?? 0)) denied();
    } finally {setBusy(false)}
  }
  return <AppDialog title="Permisos de Sistemas" kind="permission" size="sm" dirty={modified} busy={busy} onClose={close}
    footer={<>
      <Button disabled={busy} onClick={()=>{if(modified) {setSelected(flags.filter(k=>target?.permissions[k]));setModified(false)} else close()}}>{modified?"Revertir":"Cancelar"}</Button>
      <Button variant="contained" disabled={!target || busy} onClick={()=>run(true)}>Guardar permisos</Button>
    </>}>
      <Stack direction="row" gap={1} my={1} component="form" onSubmit={e=>{e.preventDefault();run(false)}}>
        <TextField required fullWidth label="ID de usuario" value={user} disabled={busy||modified} inputProps={{pattern:"[1-9][0-9]*"}}
          onChange={e=>{setUser(e.target.value);setTarget(undefined);setMessage("")}}/>
        <Button type="submit" disabled={busy||modified}>Consultar</Button>
      </Stack>
      {message && <Alert severity="error">{message}</Alert>}
      {target && <Stack>
        <Typography>Usuario #{target.user_id} · Permisos efectivos</Typography>
        {flags.map(key=><FormControlLabel key={key} label={labels[key]} control={
          <Checkbox checked={selected.includes(key)} disabled={busy || (key!=="view" && !selected.includes("view"))}
            onChange={(_,checked)=>{setModified(true);setSelected(checked?[...selected,key]:key==="view"?[]:selected.filter(k=>k!==key))}}/>
        }/>)}
        <Alert severity={selected.length?"info":"warning"}>
          {selected.length?"Guardar reemplaza la asignación completa. El perfil actual determina los permisos efectivos.":"Guardar sin permisos bloquea el catálogo para perfiles sujetos a asignaciones."}
        </Alert>
      </Stack>}
  </AppDialog>;
}
