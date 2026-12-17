import { systems } from "../../../services/systems";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import client from "../../../services/axiosClient";
import { Access } from "../../../services/systems";
import Sistemas from "./Sistemas";
import { matches } from "./SideNav";

const row = {id:13,name:"Mi tienda",slug:"mi-tienda",status:"active",blogs_count:4,blogs_limit:0};
const access:Access = {user_id:3,manage_permissions:true,permissions:{view:true,update:true,create:true,delete:true,restore:true}};
const page = {data:{ok:true,data:[row],meta:{total:1}}};
const base = "/superadmin/systems";
afterEach(()=>{vi.restoreAllMocks()});

function show(rights:Access) {
  const setView = vi.fn();
  render(<MemoryRouter><Sistemas setView={setView} access={rights}/></MemoryRouter>);
  return setView;
}
it("oculta Sistemas y no consulta el listado sin view",()=>{
  const get = vi.spyOn(client,"get").mockResolvedValue(page);
  show({...access,permissions:{...access.permissions,view:false}});
  expect(matches("sistemas",false)).toHaveLength(0);
  expect(get).not.toHaveBeenCalled();
});
it("admite sistemas sin logo y conserva los accesos de lectura",async()=>{
  const get = vi.spyOn(client,"get").mockResolvedValue(page);
  const go = show({...access,manage_permissions:false,permissions:{view:true,create:false,update:false,delete:false,restore:false}});
  const card = await screen.findByRole("article",{name:"Mi tienda"});
  expect(card.querySelector("img")).toBeNull();
  expect(screen.queryByRole("table")).toBeNull();
  expect(screen.queryByLabelText("Columnas y densidad")).toBeNull();
  expect(get).toHaveBeenCalledWith(base,expect.objectContaining({params:expect.objectContaining({page:1,per_page:30})}));
  for(const label of ["Permisos","Nuevo sistema","Editar Mi tienda","Eliminar Mi tienda"]) expect(screen.queryByRole("button",{name:label})).toBeNull();
  fireEvent.click(screen.getByRole("button",{name:"Abrir Mi tienda"}));
  expect(go).toHaveBeenCalledWith("mitienda-dashboard");
});
it("actualiza únicamente los campos modificados y conserva el slug",async()=>{
  vi.spyOn(client,"get").mockResolvedValueOnce(page).mockResolvedValueOnce({data:{data:row}}).mockResolvedValue(page);
  const patch = vi.spyOn(client,"patch").mockResolvedValue({});
  show(access);
  fireEvent.click(await screen.findByRole("button",{name:"Editar Mi tienda"}));
  fireEvent.change(await screen.findByLabelText(/Nombre/),{target:{value:"Otra tienda"}});
  fireEvent.click(screen.getByText("Guardar"));
  await waitFor(()=>expect(patch).toHaveBeenCalledWith(base+"/13",{name:"Otra tienda"}));
});
it("consulta papelera y confirma la restauración",async()=>{
  const get = vi.spyOn(client,"get").mockResolvedValue(page);
  const post = vi.spyOn(client,"post").mockResolvedValue({});
  show(access);
  await screen.findByRole("button",{name:"Ver detalle de Mi tienda"});
  fireEvent.click(screen.getByText("Papelera"));
  fireEvent.click(await screen.findByRole("button",{name:"Restaurar Mi tienda"}));
  expect(get).toHaveBeenLastCalledWith(base,expect.objectContaining({params:expect.objectContaining({trashed:1})}));
  fireEvent.click(screen.getByRole("button",{name:"Restaurar sistema"}));
  await waitFor(()=>expect(post).toHaveBeenCalledWith(base+"/13/restore"));
});
it("desmarcar consulta quita todas las acciones al reemplazar permisos",async()=>{
  vi.spyOn(client,"get").mockResolvedValueOnce(page).mockResolvedValue({data:{data:{...access,user_id:42}}});
  const put = vi.spyOn(client,"put").mockResolvedValue({});
  show(access);
  fireEvent.click(await screen.findByText("Permisos"));
  fireEvent.change(screen.getByLabelText(/ID de usuario/),{target:{value:"42"}});
  fireEvent.click(screen.getByRole("button",{name:"Consultar"}));
  fireEvent.click(await screen.findByRole("checkbox",{name:"Consultar"}));
  expect(screen.getByRole("checkbox",{name:"Editar"})).toBeDisabled();
  fireEvent.click(screen.getByText("Guardar permisos"));
  await waitFor(()=>expect(put).toHaveBeenCalledWith(base+"/permissions/42",{permissions:[]}));
});

it("crea con nombre sin imponer slug y permite baja previa confirmacion",async()=>{
  vi.spyOn(client,"get").mockResolvedValue(page);
  const post = vi.spyOn(client,"post").mockResolvedValue({});
  const remove = vi.spyOn(client,"delete").mockResolvedValue({});
  show(access);
  fireEvent.click(await screen.findByText("Nuevo sistema"));
  fireEvent.change(screen.getByLabelText(/Nombre/),{target:{value:"Nuevo"}});
  fireEvent.click(screen.getByText("Guardar"));
  await waitFor(()=>expect(post).toHaveBeenCalledWith(base,{name:"Nuevo",status:"active"}));
  fireEvent.click(await screen.findByRole("button",{name:"Eliminar Mi tienda"}));
  expect(remove).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button",{name:"Enviar a la papelera"}));
  await waitFor(()=>expect(remove).toHaveBeenCalledWith(base+"/13"));
});

it("envia busqueda al servidor y muestra errores de acceso",async()=>{
  const get = vi.spyOn(client,"get").mockResolvedValueOnce(page)
    .mockRejectedValueOnce({isAxiosError:true,response:{status:403}});
  show(access);
  await screen.findByRole("button",{name:"Ver detalle de Mi tienda"});
  fireEvent.change(screen.getByLabelText("Buscar sistemas"),{target:{value:"tienda"}});
  expect(await screen.findByRole("alert",{}, {timeout:3000})).toHaveTextContent("No tienes permiso");
  expect(get).toHaveBeenLastCalledWith(base,expect.objectContaining({params:expect.objectContaining({search:"tienda",page:1})}));
});

it("usa multipart para alta, reemplazo y edición sin duplicar logo_path",async()=>{
  const post=vi.spyOn(client,"post").mockResolvedValue({});
  const file=new File(["demo"],"marca.png",{type:"image/png"});
  await systems.save({name:"Alta",logo_path:"anterior"},undefined,file);
  await systems.save({},13,file);
  await systems.save({public_url:null,blogs_limit:0},13,file);
  expect(post.mock.calls.map(c=>c[0])).toEqual([base,base+"/13/logo",base+"/13"]);
  const bodies=post.mock.calls.map(c=>c[1] as FormData);
  bodies.forEach(body=>{
    expect(body.get("logo")).toBe(file);
    expect(body.has("logo_path")).toBe(false);
  });
  expect(bodies[2].get("_method")).toBe("PATCH");
  expect(bodies[2].get("blogs_limit")).toBe("0");
  expect(bodies[2].get("public_url")).toBe("");
});

it("muestra logo_url en el modal de detalle y pide confirmar la desvinculación",async()=>{
  vi.spyOn(client,"get").mockResolvedValueOnce(page).mockResolvedValueOnce({data:{data:{...row,logo_url:"https://example.org/a.png",public_url:"https://example.org/"}}}).mockResolvedValue(page);
  const remove=vi.spyOn(client,"delete").mockResolvedValue({});
  show(access);
  fireEvent.click(await screen.findByRole("button",{name:"Ver detalle de Mi tienda"}));
  expect(await screen.findByRole("img")).toHaveAttribute("src","https://example.org/a.png");
  expect(screen.getByRole("link")).toHaveAttribute("href","https://example.org/");
  expect(screen.getByRole("dialog")).toHaveAccessibleName("Detalle del sistema");
  fireEvent.click(screen.getByText("Desvincular logotipo"));
  expect(remove).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button",{name:"Desvincular"}));
  await waitFor(()=>expect(remove).toHaveBeenCalledWith(base+"/13/logo"));
});

it("mantiene el formulario ante 422, archivo inválido y cierre accidental",async()=>{
  vi.spyOn(client,"get").mockResolvedValue(page);
  vi.spyOn(client,"post").mockRejectedValue({isAxiosError:true,response:{status:422,data:{errors:{name:["Nombre ocupado"]}}}});
  show(access);
  fireEvent.click(screen.getByText("Nuevo sistema"));
  const name=screen.getByLabelText(/Nombre/);
  fireEvent.change(name,{target:{value:"Prueba"}});
  fireEvent.change(screen.getByLabelText("Subir logotipo"),{target:{files:[new File(["x"],"x.txt",{type:"text/plain"})]}});
  expect(screen.getByText(/Selecciona un PNG/)).toBeVisible();
  fireEvent.click(screen.getByText("Descartar"));
  fireEvent.click(screen.getByText("Guardar"));
  await waitFor(()=>expect(name).toHaveAttribute("aria-invalid","true"));
  fireEvent.keyDown(screen.getByRole("dialog"),{key:"Escape"});
  fireEvent.click(screen.getByText("Seguir editando"));
  expect(name).toHaveValue("Prueba");
  fireEvent.click(screen.getByText("Cancelar"));
  fireEvent.click(screen.getByText("Descartar cambios"));
  expect(screen.queryByRole("dialog")).toBeNull();
});

it("envía paginación y reinicia página al aplicar estado",async()=>{
  const get=vi.spyOn(client,"get").mockResolvedValue({data:{...page.data,meta:{total:80}}});
  show(access);
  fireEvent.click(await screen.findByRole("button",{name:"Página siguiente"}));
  await waitFor(()=>expect(get).toHaveBeenCalledWith(base,expect.objectContaining({params:expect.objectContaining({page:2})})));
  fireEvent.mouseDown(screen.getByRole("combobox",{name:/Estado/}));
  fireEvent.click(await screen.findByRole("option",{name:"Inactivo"}));
  await waitFor(()=>expect(get).toHaveBeenLastCalledWith(base,expect.objectContaining({params:expect.objectContaining({page:1,status:"inactive"})})));
});

it("muestra el logo del catálogo y usa iniciales si falla la imagen",async()=>{
  const logo_url="https://example.org/logo.webp";
  vi.spyOn(client,"get").mockResolvedValue({data:{...page.data,data:[{...row,logo_url}]}});
  show(access);
  const logo=await screen.findByRole("img",{name:"Logo de Mi tienda"});
  expect(logo).toHaveAttribute("src",logo_url);
  expect(logo).toHaveAttribute("loading","lazy");
  fireEvent.error(logo);
  expect(screen.getByText("MT")).toBeVisible();
  expect(screen.getByRole("button",{name:"Editar Mi tienda"}).querySelector("svg")).toBeTruthy();
});
