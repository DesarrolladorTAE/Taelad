import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { DialogProvider, useDialog, CriticalDeleteDialog } from "./dialogs";
import { ToastProvider, useToast } from "./feedback";
import { DataTable } from "./DataTable";

it("separa cancelación, cierre y confirmación y devuelve el foco",async()=>{
  const result=vi.fn();
  function Trigger(){
    const dialog=useDialog();
    return <button onClick={()=>dialog.confirm({title:"Aplicar cambios"}).then(result)}>Abrir</button>;
  }
  render(<DialogProvider><Trigger/></DialogProvider>);
  const trigger=screen.getByText("Abrir");
  trigger.focus();
  fireEvent.click(trigger);
  fireEvent.keyDown(screen.getByRole("dialog"),{key:"Escape"});
  await waitFor(()=>expect(result).toHaveBeenLastCalledWith("close"));
  expect(trigger).toHaveFocus();
  fireEvent.click(trigger);
  fireEvent.click(screen.getByText("Cancelar"));
  await waitFor(()=>expect(result).toHaveBeenLastCalledWith("cancel"));
  fireEvent.click(trigger);
  fireEvent.click(screen.getByText("Confirmar"));
  await waitFor(()=>expect(result).toHaveBeenLastCalledWith("confirm"));
});
it("exige texto y evita confirmación destructiva por Enter",async()=>{
  const remove=vi.fn();
  render(<CriticalDeleteDialog title="Borrar prueba" onConfirm={remove} onClose={vi.fn()}/>);
  const submit=screen.getByRole("button",{name:"Eliminar definitivamente"});
  expect(submit).toBeDisabled();
  fireEvent.change(screen.getByLabelText("Escribe ELIMINAR"),{target:{value:"ELIMINAR"}});
  expect(fireEvent.keyDown(submit,{key:"Enter"})).toBe(false);
  expect(remove).not.toHaveBeenCalled();
  fireEvent.click(submit);
  fireEvent.click(submit);
  await waitFor(()=>expect(remove).toHaveBeenCalledTimes(1));
});
it("agrupa avisos iguales y limita la pila a tres",()=>{
  function Trigger(){
    const toast=useToast()!;
    return <button onClick={()=>["Uno","Uno","Dos","Tres","Cuatro"].forEach(t=>toast.success(t))}>Avisar</button>;
  }
  render(<ToastProvider><Trigger/></ToastProvider>);
  fireEvent.click(screen.getByText("Avisar"));
  expect(screen.getAllByRole("status")).toHaveLength(3);
  expect(screen.getAllByText("Uno")).toHaveLength(1);
  expect(screen.queryByText("Cuatro")).toBeNull();
});
it("ordena, busca, expande y selecciona filas locales",async()=>{
  render(<DataTable label="Pruebas" id={row=>row} rows={["Beta","Alfa"]} columns={[{key:"name",label:"Nombre",value:r=>r,render:r=>r}]}
    bulk={rows=><span>Selección {rows.length}</span>} expand={r=>"Detalle "+r} debounce={1}/>);
  fireEvent.click(screen.getByText("Nombre"));
  expect(screen.getAllByRole("row")[1]).toHaveTextContent("Alfa");
  fireEvent.click(screen.getByLabelText("Seleccionar página"));
  expect(screen.getByText("Selección 2")).toBeVisible();
  fireEvent.click(screen.getByRole("button",{name:"Detalles Alfa"}));
  expect(screen.getByText("Detalle Alfa")).toBeVisible();
  fireEvent.change(screen.getByLabelText("Buscar"),{target:{value:"beta"}});
  await waitFor(()=>expect(screen.queryByText("Alfa")).toBeNull());
});
