import type { IconType, IconBaseProps } from "react-icons";
import { ReactNode } from "react";
import { Drawer, Paper, TableContainer, Box, Card, CardContent, Stack, Typography } from "@mui/material";

export function MetricCard({title,value,icon}:{title:string;value:ReactNode;icon:ReactNode}) {
  return <Card variant="outlined" sx={{height:"100%"}}>
    <CardContent>
      <Stack direction="row" alignItems="center" justifyContent="space-between" gap={1} mb={2}>
        <Typography fontWeight={500} color="text.secondary">{title}</Typography>
        <Box sx={{display:"grid",placeItems:"center",bgcolor:"action.selected",color:"primary.main",p:.8,borderRadius:2,"& svg":{fontSize:20}}}>{icon}</Box>
      </Stack>
      <Typography variant="h4" component="div" sx={{overflowWrap:"anywhere",fontVariantNumeric:"tabular-nums"}}>{value}</Typography>
    </CardContent>
  </Card>
}

export function PageHeader({title,description,actions}:{title:string;description:ReactNode;actions?:ReactNode}) {
  return <Stack component="header" direction={{xs:"column",lg:"row"}} alignItems={{lg:"center"}} justifyContent="space-between" gap={2} mb={3} sx={{overflowWrap:"anywhere","& > .MuiStack-root":{flexWrap:"wrap",maxWidth:"100%"}}}>
    <Box>
      <Typography variant="h4" component="h1">{title}</Typography>
      <Box sx={{color:"text.secondary",mt:.75,fontSize:14}}>{description}</Box>
    </Box>
    {actions}
  </Stack>
}

export function AppDrawer({open,onClose,children,label,width=560}:{
  width?:360|480|560|720;
  open:boolean;onClose:()=>void;children:ReactNode;label:string;
}) {
  return <Drawer open={open} anchor="right" transitionDuration={240} onClose={onClose}
    PaperProps={{role:"dialog","aria-modal":true,"aria-label":label,
      sx:{width:{xs:"100vw",sm:width},maxWidth:"100%",height:"100dvh",overflowY:"auto",pb:"env(safe-area-inset-bottom)","& .MuiDialogContent-root":{py:2,overflowY:"auto"}}}}>
    {children}
  </Drawer>
}

export const DetailDrawer=AppDrawer,FormDrawer=AppDrawer,FilterDrawer=AppDrawer;
export function TableRegion({children,label}:{children:ReactNode;label:string}) {
  return <TableContainer component={Paper} variant="outlined" role="region" aria-label={label}
    tabIndex={0} sx={{width:"100%",overflowX:"auto","& table":{minWidth:960}}}>
    {children}
  </TableContainer>
}

export function WorkspaceIcon({icon,...props}:IconBaseProps & {icon:IconType}) {
  return <>{icon(props)}</>;
}
