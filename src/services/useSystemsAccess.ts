import { createContext, useState, useEffect } from "react";
import { Access, failure, systems } from "./systems";

export const CatalogVisible = createContext(false);

export function useSystemsAccess() {
  const [access,setAccess] = useState<Access>();
  const [accessError,setAccessError] = useState("");
  const [revision,setRevision] = useState(0);
  const refresh = () => setRevision(n=>n+1);
  useEffect(()=>{
    const controller = new AbortController();
    setAccessError("");
    systems.access(undefined,controller.signal).then(data=>{
      if (!controller.signal.aborted) setAccess(data);
    }).catch(error=>{
      if (!controller.signal.aborted) {
        setAccess(undefined);
        setAccessError(failure(error).message);
      }
    });
    return ()=>controller.abort();
  },[revision]);
  return {access,accessError,refresh};
}
