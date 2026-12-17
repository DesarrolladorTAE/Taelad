import { Fragment, ReactNode, useEffect, useState } from "react";
import { Box, Button, Checkbox, Menu, MenuItem, Stack, Table, TableBody, TableCell,
  TableContainer, TableHead, TablePagination, TableRow, TableSortLabel, TextField, useMediaQuery, useTheme } from "@mui/material";
import { LuChevronDown, LuChevronRight, LuRefreshCw, LuSettings2 } from "react-icons/lu";
import { WorkspaceIcon } from "../components/WorkspaceUI";
import { AppIconButton } from "./controls";
import { EmptyState, ErrorState, NoResultsState, TableSkeleton } from "./feedback";

export type Column<T> = {
  key:string;label:string;render:(row:T)=>ReactNode;value?:(row:T)=>string|number;
  align?:"left"|"right"|"center";fixed?:boolean;hidden?:boolean;
};
type Server = {page:number;per_page:number;total:number;search:string;
  change:(params:{page:number;per_page:number;search:string})=>void};
type Props<T>={
  label:string;rows:T[];id:(row:T)=>string|number;columns:Column<T>[];
  card?:(row:T,actions:ReactNode)=>ReactNode;
  server?:Server;debounce?:number;searchLabel?:string;filters?:ReactNode;advanced?:ReactNode;
  filtered?:boolean;filter?:(row:T)=>boolean;loading?:boolean;error?:string;refresh?:()=>void;
  actions?:(row:T)=>ReactNode;bulk?:(selection:T[])=>ReactNode;expand?:(row:T)=>ReactNode;
  exportRows?:(rows:T[])=>void;emptyText?:string;
};
const sizes={Compacta:40,Estándar:52,Cómoda:64};
export function DataTable<T>({label,rows,id,columns,server,debounce=300,searchLabel="Buscar",filters,advanced,
  filter,filtered,loading,error,refresh,card,actions,bulk,expand,exportRows,emptyText}:Props<T>){
  const mobile=useMediaQuery(useTheme().breakpoints.down("sm"));
  const [local,setLocal]=useState({page:1,per_page:10,search:""});
  const {page,per_page,search}=server??local;
  const [input,setInput]=useState(search);
  const [anchor,setAnchor]=useState<HTMLElement|null>(null);
  const [details,setDetails]=useState(false);
  const [hidden,setHidden]=useState(()=>columns.filter(c=>c.hidden).map(c=>c.key));
  const [density,setDensity]=useState<keyof typeof sizes>("Estándar");
  const [expanded,setExpanded]=useState<string|number>();
  const [selected,setSelected]=useState<(string|number)[]>([]);
  const [sort,setSort]=useState({key:"",desc:false});
  const visible=columns.filter(c=>!hidden.includes(c.key));
  const change=server?.change??setLocal;
  useEffect(()=>{setInput(search)},[search]);
  useEffect(()=>{
    if(input.trim()===search)return;
    const timer=setTimeout(()=>change({page:1,per_page,search:input.trim()}),debounce);
    return ()=>clearTimeout(timer);
  },[input,search,per_page,debounce,change]);
  const filteredRows=server?rows:rows.filter(r=>(!filter||filter(r)) && (!search ||
    columns.some(c=>c.value && String(c.value(r)).toLocaleLowerCase().includes(search.toLocaleLowerCase()))));
  const field=columns.find(c=>c.key===sort.key)?.value;
  if(field && !server)filteredRows.sort((a,b)=>String(field(a)).localeCompare(String(field(b)),"es",{numeric:true})*(sort.desc?-1:1));
  const total=server?.total??filteredRows.length;
  const current=Math.min(page,Math.max(1,Math.ceil(total/per_page)));
  const slice=server?rows:filteredRows.slice((current-1)*per_page,current*per_page);
  const picked=slice.filter(row=>selected.includes(id(row)));
  const all=!!slice.length && picked.length===slice.length;
  useEffect(()=>{setSelected([]);setExpanded(undefined)},[page,per_page,search,sort]);
  const span=visible.length+Number(!!bulk)+Number(!!actions)+Number(!!expand);
  const pinned={position:"sticky",left:0,zIndex:1,bgcolor:"background.paper"} as const;
  return <>
    <Stack direction="row" flexWrap="wrap" alignItems="center" gap={1.5} p={2}>
      <TextField label={searchLabel} type="search" value={input} onChange={e=>setInput(e.target.value)}
        sx={{flex:"1 1 220px",minWidth:0,maxWidth:"100%"}}/>
      {filters}
      {advanced && <Button aria-expanded={details} onClick={()=>setDetails(!details)}>Filtros</Button>}
      {refresh && <AppIconButton aria-label="Actualizar" disabled={loading} onClick={refresh}><WorkspaceIcon icon={LuRefreshCw} size={18}/></AppIconButton>}
      {!card && <AppIconButton aria-label="Columnas y densidad" onClick={e=>setAnchor(e.currentTarget)}><WorkspaceIcon icon={LuSettings2} size={18}/></AppIconButton>}
      {exportRows && <Button disabled={!filteredRows.length} onClick={()=>exportRows(filteredRows)}>Exportar</Button>}
      {bulk && !!picked.length && bulk(picked)}
    </Stack>
    {mobile && <Stack px={2} gap={1} pb={1}>
      {!server && visible.some(c=>c.value) && <TextField label="Ordenar por" select value={sort.key?sort.key+":"+sort.desc:""}
        onChange={e=>{const [key,dir]=e.target.value.split(":");setSort({key,desc:dir==="true"})}}>
        <MenuItem value="">Sin ordenar</MenuItem>
        {visible.filter(c=>c.value).flatMap(c=>[false,true].map(desc=><MenuItem key={c.key+desc} value={c.key+":"+desc}>{c.label} · {desc?"Descendente":"Ascendente"}</MenuItem>))}
      </TextField>}
      {bulk && !!slice.length && <Button onClick={()=>setSelected(all?[]:slice.map(id))}>{all?"Quitar selección":"Seleccionar página"}</Button>}
    </Stack>}
    {details && <Box px={2} pb={2}>{advanced}</Box>}
    <Menu open={!!anchor} anchorEl={anchor} onClose={()=>setAnchor(null)}>
      {columns.map(c=><MenuItem role="menuitemcheckbox" aria-checked={!hidden.includes(c.key)} key={c.key}
        disabled={visible.length===1 && visible[0].key===c.key}
        onClick={()=>setHidden(hidden.includes(c.key)?hidden.filter(k=>k!==c.key):[...hidden,c.key])}>
        <Checkbox checked={!hidden.includes(c.key)} tabIndex={-1} readOnly/>{c.label}</MenuItem>)}
      {(Object.keys(sizes) as (keyof typeof sizes)[]).map(d=><MenuItem key={d} selected={density===d} onClick={()=>{setDensity(d);setAnchor(null)}}>{d}</MenuItem>)}
    </Menu>
    {loading?<TableSkeleton/>:error?<ErrorState title={error} action={refresh&&<Button onClick={refresh}>Reintentar</Button>}/>:
      !slice.length?(filtered||search?<NoResultsState description="Ajusta la búsqueda o los filtros."/>:<EmptyState description={emptyText}/>):<>
      {card ? <Box component="section" aria-label={label} sx={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(min(100%, 310px),1fr))",gap:2,px:2,pb:2}}>
        {slice.map(row=><Fragment key={id(row)}>{card(row,actions?.(row))}</Fragment>)}
      </Box> : <TableContainer tabIndex={0} role="region" aria-label={label} sx={{maxHeight:"65dvh"}}>
        <Table stickyHeader aria-label={label} sx={{
          "& tbody .MuiTableCell-root":{height:sizes[density],py:density==="Compacta" ? .25 : 1,overflowWrap:"anywhere"},
          ...(mobile && {"&,& tbody,& tr,& td":{display:"block",width:"100%"},"& thead":{display:"none"},
            "& tbody tr":{borderTop:1,borderColor:"divider",py:1},"& tbody .MuiTableCell-root":{height:"auto",border:0,textAlign:"left",py:.75}}),
        }}>
          <TableHead><TableRow>
            {bulk && <TableCell padding="checkbox"><Checkbox inputProps={{"aria-label":"Seleccionar página"}} checked={all} indeterminate={!all&&!!picked.length}
              onChange={()=>setSelected(all?[]:slice.map(id))}/></TableCell>}
            {expand && <TableCell/>}
            {visible.map(c=><TableCell key={c.key} align={c.align} sx={c.fixed?{left:0,zIndex:3}:{}}>
              {c.value&&!server?<TableSortLabel active={sort.key===c.key} direction={sort.key===c.key&&sort.desc?"desc":"asc"}
                onClick={()=>setSort({key:c.key,desc:c.key===sort.key&&!sort.desc})}>{c.label}</TableSortLabel>:c.label}
            </TableCell>)}
            {actions && <TableCell align="right">Acciones</TableCell>}
          </TableRow></TableHead>
          <TableBody>{slice.map(row=>{
            const key=id(row);
            const checked=selected.includes(key);
            return <Fragment key={key}>
              <TableRow selected={checked}>
                {bulk && <TableCell padding="checkbox"><Checkbox checked={checked} inputProps={{"aria-label":"Seleccionar "+key}}
                  onChange={()=>setSelected(checked?selected.filter(k=>k!==key):[...selected,key])}/></TableCell>}
                {expand && <TableCell><AppIconButton aria-label={"Detalles "+key} aria-expanded={expanded===key} onClick={()=>setExpanded(expanded===key?undefined:key)}>
                  <WorkspaceIcon icon={expanded===key?LuChevronDown:LuChevronRight}/></AppIconButton></TableCell>}
                {visible.map(c=><TableCell key={c.key} align={c.align} sx={c.fixed&&!mobile?pinned:{}}>
                  {mobile && <Box sx={{color:"text.secondary",fontSize:12,mb:.25}}>{c.label}</Box>}{c.render(row)}
                </TableCell>)}
                {actions && <TableCell align="right"><Stack direction="row" flexWrap="wrap" gap={.5} justifyContent={mobile?"start":"end"}>{actions(row)}</Stack></TableCell>}
              </TableRow>
              {expand && expanded===key && <TableRow><TableCell colSpan={span}>{expand(row)}</TableCell></TableRow>}
            </Fragment>;
          })}</TableBody>
        </Table>
      </TableContainer>}
      <TablePagination component="div" count={total} rowsPerPage={per_page} page={current-1}
        rowsPerPageOptions={[10,30,50,100]} labelRowsPerPage={card?"Tarjetas":"Filas"} labelDisplayedRows={({from,to,count})=>from+"–"+to+" de "+count}
        getItemAriaLabel={type=>type==="next"?"Página siguiente":"Página anterior"}
        onPageChange={(_,p)=>change({page:p+1,per_page,search})}
        onRowsPerPageChange={e=>change({page:1,per_page:Number(e.target.value),search})}/>
    </>}
  </>;
}
