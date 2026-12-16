import { isAxiosError } from "axios";
import client from "./axiosClient";

export const labels = { view:"Consultar", create:"Crear", update:"Editar", delete:"Eliminar", restore:"Restaurar" };
export type Permission = keyof typeof labels;
export type Access = {
  user_id:number;
  permissions:Record<Permission,boolean>;
  manage_permissions:boolean;
};
export type Fields = {
  name:string;
  slug:string;
  description:string|null;
  status:"active"|"inactive";
  public_url:string|null;
  logo_path:string|null;
  primary_color:string|null;
  blogs_limit:number;
};
export type System = Fields & { id:number; blogs_count?:number; logo_url?:string|null };
type Result<T> = {ok:boolean; data:T};
type Page = Result<System[]> & {meta:{total:number;current_page:number;last_page:number;per_page:number}};
const base = "/superadmin/systems";

export const systems = {
  access: async (id?:number,signal?:AbortSignal) =>
    (await client.get<Result<Access>>(base+"/permissions"+(id ? "/"+id : ""),{signal})).data.data,
  grant: (id:number,permissions:Permission[]) => client.put(base+"/permissions/"+id,{permissions}),
  list: async (params:{page:number;per_page:number;search?:string;status?:string;trashed?:1},signal:AbortSignal) =>
    (await client.get<Page>(base,{params,signal})).data,
  detail: async (id:number,signal:AbortSignal) =>
    (await client.get<Result<System>>(base+"/"+id,{signal})).data.data,
  save(body:Partial<Fields>,id?:number,file?:File) {
    if (!file) return id ? client.patch(base+"/"+id,body) : client.post(base,body);
    const form = new FormData();
    form.append("logo",file);
    const entries = Object.entries(body).filter(([key])=>key!=="logo_path");
    if (id && !entries.length) return client.post(base+"/"+id+"/logo",form);
    if (id) form.append("_method","PATCH");
    for (const [key,value] of entries) form.append(key,value==null?"":String(value));
    return client.post(id ? base+"/"+id : base,form);
  },
  unlinkLogo:(id:number)=>client.delete(base+"/"+id+"/logo"),
  remove: (id:number) => client.delete(base+"/"+id),
  restore: (id:number) => client.post(base+"/"+id+"/restore"),
};

export function failure(error:unknown) {
  const response = isAxiosError(error) ? error.response : undefined;
  const errors:Record<string,string[]> = response?.data?.errors ?? {};
  const messages:Record<number,string> = {
    401:"Inicia sesión de nuevo para continuar.",
    403:"No tienes permiso para esta operación.",
    404:"El registro solicitado ya no está disponible.",
    422:Object.values(errors).flat().join(" ") || response?.data?.message || "Revisa los datos ingresados.",
  };
  return {errors,status:response?.status,message:messages[response?.status ?? 0] || "No se pudo completar la solicitud. Inténtalo de nuevo."};
}
