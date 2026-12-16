import { ReactNode, useState } from "react";
import { Box, Button, ButtonProps, CircularProgress, IconButton, IconButtonProps, Menu, MenuItem, Tooltip } from "@mui/material";
import { LuEllipsis } from "react-icons/lu";
import { WorkspaceIcon } from "../components/WorkspaceUI";

export { Tabs as AppTabs, ToggleButtonGroup as SegmentedControl, Accordion as AppAccordion,
  Tooltip as AppTooltip, Popover as AppPopover, Chip as StatusBadge, Chip as FilterChip,
  Breadcrumbs, Pagination, Stepper, LinearProgress as ProgressBar, Avatar as AppAvatar, AvatarGroup } from "@mui/material";
export const heights = {xs:28,sm:32,md:40,lg:44,xl:48};
export const variants = ["primary","secondary","outline","ghost","soft","brand","destructive","link"] as const;
type Style = {variant?:typeof variants[number]; size?:keyof typeof heights; loading?:boolean};
function appearance({variant="primary",size="md"}:Style) {
  return {
    minHeight:heights[size], borderRadius:2,
    ...(variant==="soft" && {bgcolor:"action.selected"}),
    ...(variant==="secondary" && {bgcolor:"action.hover",color:"text.primary"}),
    ...(variant==="link" && {textDecoration:"underline"}),
    ...(variant==="brand" && {bgcolor:"primary.main",color:"primary.contrastText","&:hover":{bgcolor:"primary.dark"}}),
    "@media(pointer:coarse)":{minHeight:44,minWidth:44},
  };
}
export function AppButton({variant="primary",size,loading,children,sx,disabled,...props}:Omit<ButtonProps,"variant"|"size"> & Style) {
  return <Button {...props} variant={variant==="outline"?"outlined":["primary","brand","destructive"].includes(variant)?"contained":"text"}
    color={variant==="destructive"?"error":props.color} disabled={disabled||loading} aria-busy={loading}
    sx={[appearance({variant,size}),...(Array.isArray(sx)?sx:[sx||{}])]}>
    <Box component="span" sx={{visibility:loading?"hidden":"visible"}}>{children}</Box>
    {loading && <CircularProgress size={17} color="inherit" sx={{position:"absolute"}}/>}
  </Button>;
}
export function AppIconButton({variant="ghost",size="md",loading,children,disabled,sx,...props}:Omit<IconButtonProps,"size"> & Style & {"aria-label":string}) {
  return <Tooltip describeChild title={props["aria-label"]}><span><IconButton {...props} disabled={disabled||loading} aria-busy={loading}
    sx={[appearance({variant,size}),{width:heights[size],p:0},
      variant==="primary" && {color:"background.paper",bgcolor:"text.primary","&:hover":{bgcolor:"text.secondary"}},
      variant==="destructive" && {color:"error.main"},variant==="outline" && {border:1,borderColor:"divider"},
      ...(Array.isArray(sx)?sx:[sx||{}])]}>{loading?<CircularProgress size={16}/>:children}</IconButton></span></Tooltip>;
}

export type Action = {label:string;run:()=>void;danger?:boolean;disabled?:boolean};
export function ActionMenu({actions,label="Acciones",icon}:{actions:Action[];label?:string;icon?:ReactNode}) {
  const [anchor,setAnchor]=useState<HTMLElement|null>(null);
  if (!actions.length) return null;
  return <>
    <AppIconButton aria-label={label} aria-haspopup="menu" aria-expanded={!!anchor} onClick={e=>setAnchor(e.currentTarget)}>
      {icon??<WorkspaceIcon icon={LuEllipsis} size={20}/>}
    </AppIconButton>
    <Menu open={!!anchor} anchorEl={anchor} onClose={()=>setAnchor(null)}>
      {actions.map(a=><MenuItem key={a.label} disabled={a.disabled} sx={{color:a.danger?"error.main":"text.primary"}}
        onClick={()=>{setAnchor(null);a.run()}}>{a.label}</MenuItem>)}
    </Menu>
  </>;
}
export const ContextMenu = ActionMenu;
