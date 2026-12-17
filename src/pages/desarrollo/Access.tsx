import { createContext, ReactNode, useContext } from "react";
import { useResource } from "./api";

export type ResidencyMode = "manage" | "evaluate" | "personal";
export function useDevelopmentAccess() {
  const catalog = useResource("desarrollo/catalogo");
  const flags = catalog.data?.permissions;
  const own = flags?.view_own_profile === true;
  const team = flags?.view_team === true;
  const manage = flags?.manage_profiles === true;
  const profile = useResource(own ? "desarrollo/perfil" : "");
  const user = profile.data?.profile ?? profile.data?.user ?? profile.data;
  const mode: ResidencyMode | undefined = manage
    ? "manage"
    : team
      ? "evaluate"
      : own && user?.level === "junior"
        ? "personal"
        : undefined;
  return { catalog, own, team, manage, profile, user, mode };
}
const Context = createContext<ReturnType<typeof useDevelopmentAccess> | null>(
  null,
);
export function DevelopmentProvider({ children }: { children: ReactNode }) {
  const access = useDevelopmentAccess();
  return <Context.Provider value={access}>{children}</Context.Provider>;
}
export const useDevelopment = () => useContext(Context);
