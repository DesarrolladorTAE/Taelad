import { ReactNode, useEffect, useId, useRef, useState } from "react";
import { Autocomplete, Box, Button, CircularProgress, InputAdornment, Stack, TextField, TextFieldProps, Typography } from "@mui/material";
import { AppButton } from "./controls";
export { Checkbox, RadioGroup, Switch, Autocomplete, Select } from "@mui/material";

export type FieldProps=TextFieldProps & {
  scale?:"compact"|"standard"|"large";description?:ReactNode;loading?:boolean;validated?:boolean;
  readOnly?:boolean;leading?:ReactNode;trailing?:ReactNode;
};
export function FormField({scale="standard",description,loading,validated,readOnly,leading,trailing,InputProps,sx,helperText,disabled,...props}:FieldProps){
  const height={compact:36,standard:42,large:48}[scale];
  return <TextField fullWidth {...props} disabled={disabled||loading}
    InputProps={{...InputProps,readOnly:readOnly??InputProps?.readOnly,
      startAdornment:leading?<InputAdornment position="start">{leading}</InputAdornment>:InputProps?.startAdornment,
      endAdornment:loading||trailing||validated?<InputAdornment position="end">{loading?<CircularProgress size={16}/>:trailing??"✓"}</InputAdornment>:InputProps?.endAdornment}}
    helperText={helperText??description} FormHelperTextProps={{role:props.error?"alert":undefined,...props.FormHelperTextProps}}
    sx={[{"& .MuiInputBase-root":{minHeight:height},"& label":{fontSize:13}},...(Array.isArray(sx)?sx:[sx||{}])]}/>;
}
const input=(options:FieldProps)=>(props:FieldProps)=><FormField {...options} {...props}/>;
export const TextInput=FormField,NumberInput=input({type:"number"}),CurrencyInput=input({leading:"$",inputProps:{inputMode:"decimal"}}),
  EmailInput=input({type:"email"}),PhoneInput=input({type:"tel"}),PasswordInput=input({type:"password"}),
  Textarea=input({multiline:true,minRows:3}),SearchInput=input({type:"search"}),
  DatePicker=input({type:"date",InputLabelProps:{shrink:true}}),TimePicker=input({type:"time",InputLabelProps:{shrink:true}}),
  OTPInput=input({autoComplete:"one-time-code",inputProps:{inputMode:"numeric",pattern:"[0-9]*"}}),
  MultiSelect=input({select:true,SelectProps:{multiple:true},defaultValue:[]});
export function DateRangePicker({start,end}:{start:FieldProps;end:FieldProps}){
  return <Stack direction={{xs:"column",sm:"row"}} gap={2}><DatePicker label="Desde" {...start}/><DatePicker label="Hasta" {...end}/></Stack>;
}
export function AsyncAutocomplete({load,label,onChange}:{load:(text:string,signal:AbortSignal)=>Promise<string[]>;label:string;onChange:(value:string|null)=>void}){
  const [text,setText]=useState("");
  const [items,setItems]=useState<string[]>([]);
  const [loading,setLoading]=useState(false);
  const [failed,setFailed]=useState(false);
  useEffect(()=>{
    const controller=new AbortController();
    const timer=setTimeout(async()=>{
      setLoading(true);setFailed(false);
      try{const result=await load(text,controller.signal);if(!controller.signal.aborted)setItems(result)}
      catch{if(!controller.signal.aborted){setFailed(true);setItems([])}}
      finally{if(!controller.signal.aborted)setLoading(false)}
    },300);
    return ()=>{controller.abort();clearTimeout(timer)};
  },[text,load]);
  return <Autocomplete options={items} loading={loading} filterOptions={x=>x} onInputChange={(_,v)=>setText(v)}
    onChange={(_,v)=>onChange(v)} renderInput={params=><TextField {...params} label={label} error={failed} helperText={failed?"Error al buscar":undefined}/>}/>;
}
export function FormGrid({children}:{children:ReactNode}){
  return <Box sx={{display:"grid",gridTemplateColumns:{xs:"minmax(0,1fr)",sm:"repeat(2,minmax(0,1fr))"},gap:2.25,pt:1,"& > *":{minWidth:0}}}>{children}</Box>;
}
export function SectionHeader({title,description}:{title:string;description?:ReactNode}){
  return <Box><Typography variant="h6">{title}</Typography><Typography component="div" color="text.secondary">{description}</Typography></Box>;
}
export function FormSection({title,description,children}:{title:string;description?:ReactNode;children:ReactNode}){
  return <Box component="section" sx={{display:"grid",gridTemplateColumns:{md:"1fr 2fr"},gap:2,mb:4}}>
    <SectionHeader title={title} description={description}/>
    <FormGrid>{children}</FormGrid>
  </Box>;
}
export function FormActions({cancel,busy,form,label="Guardar",back}:{cancel:()=>void;busy?:boolean;form:string;label?:string;back?:()=>void}){
  return <Stack direction="row" gap={1} flexWrap="wrap" justifyContent="end">
    {back && <AppButton variant="ghost" disabled={busy} onClick={back}>Regresar</AppButton>}
    <AppButton variant="outline" disabled={busy} onClick={cancel}>Cancelar</AppButton>
    <AppButton form={form} type="submit" loading={busy}>{label}</AppButton>
  </Stack>;
}
type FileProps={label:string;accept?:string;disabled?:boolean;onFile:(file?:File)=>void};
export function FileUpload({label,accept,disabled,onFile}:FileProps){
  const id=useId();
  return <Box onDragOver={e=>e.preventDefault()} onDrop={e=>{
    e.preventDefault();if(!disabled && e.dataTransfer.files.length)onFile(e.dataTransfer.files[0]);
  }} sx={{p:1.5,border:"1px dashed",borderColor:"divider",borderRadius:2,overflowWrap:"anywhere"}}>
    <Typography component="label" htmlFor={id} display="block" mb={1}>{label}</Typography>
    <input type="file" id={id} accept={accept} disabled={disabled} style={{maxWidth:"100%"}}
      onChange={e=>{onFile(e.target.files?.[0]);e.target.value=""}}/>
  </Box>;
}
export const Dropzone=FileUpload;
export function FilePreview({src,alt}:{src:string;alt:string}){
  return <Box component="img" src={src} alt={alt} referrerPolicy="no-referrer" sx={{width:96,maxWidth:"100%",height:68,objectFit:"contain",borderRadius:2,bgcolor:"action.hover"}}/>;
}
export function ImageUpload({file,onFile,disabled,onValidation}:{file?:File;onFile:(file?:File)=>void;disabled?:boolean;onValidation:(error:string,pending:boolean)=>void}){
  const [preview,setPreview]=useState("");
  const version=useRef(0);
  useEffect(()=>{
    if(!file){setPreview("");return}
    const url=URL.createObjectURL(file);setPreview(url);
    return ()=>URL.revokeObjectURL(url);
  },[file]);
  async function select(next?:File){
    const request=++version.current;
    onFile(undefined);
    if(!next)return onValidation("",false);
    if(!["image/png","image/jpeg","image/webp"].includes(next.type)||next.size>2097152)
      return onValidation("Selecciona un PNG, JPEG o WebP de hasta 2 MiB.",false);
    onValidation("",true);
    const url=URL.createObjectURL(next);
    try{
      const img=new Image();img.src=url;await img.decode();
      if(request!==version.current)return;
      if(img.naturalWidth>4096||img.naturalHeight>4096)return onValidation("El máximo es 4096 × 4096 píxeles.",false);
      onFile(next);onValidation("",false);
    }catch{if(request===version.current)onValidation("La imagen no se pudo leer.",false)}
    finally{URL.revokeObjectURL(url)}
  }
  return <Stack gap={1}>
    <FileUpload label="Subir logotipo" disabled={disabled} accept="image/png,image/jpeg,image/webp" onFile={select}/>
    <Typography variant="caption" color="text.secondary">PNG, JPEG o WebP · Hasta 2 MiB y 4096 × 4096 px</Typography>
    {file && <Stack direction="row" flexWrap="wrap" gap={1} alignItems="center">
      {preview && <FilePreview src={preview} alt="Vista previa"/>}
      <Typography sx={{overflowWrap:"anywhere"}}>{file.name}</Typography>
      <Button disabled={disabled} onClick={()=>select()}>Descartar archivo</Button>
    </Stack>}
  </Stack>;
}
