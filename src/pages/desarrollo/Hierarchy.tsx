import { spanish } from "./spanish";
import { WorkspaceIcon } from "../Superadmin/components/WorkspaceUI";
import {
  Avatar,
  Box,
  Button,
  Chip,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import { alpha } from "@mui/material/styles";
import {
  LuCrown,
  LuWorkflow,
  LuCode,
  LuGraduationCap,
  LuUserRound,
  LuPencil,
  LuFolderOpen,
} from "react-icons/lu";

type Member = {
  id: number;
  role: number | string;
  full_name?: string;
  name?: string;
  apellidos?: string;
  email?: string;
  level?: string | null;
  level_label?: string;
  specialties?: string[];
};
const ranks: Record<
  string,
  { label: string; color: string; Icon: typeof LuCode }
> = {
  super_admin: { label: "Super Admin", color: "#8050c7", Icon: LuCrown },
  project_manager: {
    label: "Project Manager",
    color: "#196ec5",
    Icon: LuWorkflow,
  },
  senior: { label: "Senior", color: "#008479", Icon: LuCode },
  junior: { label: "Junior", color: "#b6610a", Icon: LuGraduationCap },
  unassigned: { label: "Sin nivel", color: "#64748b", Icon: LuUserRound },
};

type Props = {
  rows: Member[];
  personal?: boolean;
  levels: Record<string, string>;
  specialties: Record<string, string>;
  manage?: boolean;
  looking?: boolean;
  onEdit?: (user: Member) => void;
  onRecord?: (user: Member) => void;
};
export default function Hierarchy({
  rows,
  personal,
  levels,
  specialties,
  manage,
  looking,
  onEdit,
  onRecord,
}: Props) {
  // La API ya entrega el orden jerárquico y alfabético de cada página.
  const groups: { rank: string; members: Member[] }[] = [];
  for (const user of rows) {
    const rank =
      Number(user.role) === 3 ? "super_admin" : user.level || "unassigned";
    if (groups.at(-1)?.rank !== rank) groups.push({ rank, members: [] });
    groups[groups.length - 1].members.push(user);
  }
  return (
    <Stack
      aria-label={personal ? "Mi perfil" : "Jerarquía del equipo"}
      alignItems="center"
    >
      {groups.map(({ rank, members }, i) => {
        const { label, color, Icon } = ranks[rank] ?? ranks.unassigned;
        const title = spanish(members[0].level_label || levels[rank] || label);
        return (
          <Stack
            component="section"
            key={members[0].id}
            alignItems="center"
            width="100%"
            aria-label={title}
          >
            {i > 0 && (
              <Box
                aria-hidden
                sx={{
                  height: 28,
                  borderLeft:
                    "2px " + (rank === "unassigned" ? "dashed" : "solid"),
                  borderColor: "divider",
                }}
              />
            )}
            <Stack
              direction="row"
              gap={1}
              alignItems="center"
              sx={{
                px: 2,
                py: 0.8,
                borderRadius: 8,
                bgcolor: (t) =>
                  alpha(color, t.palette.mode === "dark" ? 0.22 : 0.08),
                border: "1px solid",
                borderColor: alpha(color, 0.35),
              }}
            >
              <WorkspaceIcon icon={Icon} color={color} size={19} aria-hidden />
              <Typography component="h3" variant="subtitle1" fontWeight={700}>
                {title}
              </Typography>
              {!personal && (
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ pl: 1, borderLeft: 1, borderColor: alpha(color, 0.4) }}
                >
                  {members.length}{" "}
                  {members.length === 1 ? "persona" : "personas"}
                </Typography>
              )}
            </Stack>
            <Box
              aria-hidden
              sx={{
                height: 14,
                borderLeft: 2,
                borderColor: alpha(color, 0.45),
              }}
            />
            <Box
              sx={{
                width: "100%",
                display: "flex",
                gap: 1.5,
                flexWrap: "wrap",
                justifyContent: "center",
              }}
            >
              {members.map((user) => {
                const name =
                  user.full_name ||
                  [user.name, user.apellidos].filter(Boolean).join(" ");
                const words = name.trim().split(/\s+/);
                const initials =
                  (words[0][0] || "") +
                  (words.length > 1 ? words.at(-1)?.[0] || "" : "");
                const editable = manage && Number(user.role) === 4;
                return (
                  <Paper
                    key={user.id}
                    component="article"
                    variant="outlined"
                    sx={{
                      width: "100%",
                      maxWidth: personal
                        ? 520
                        : members.length === 1
                          ? 380
                          : 340,
                      flex: "1 1 285px",
                      minWidth: 0,
                      borderRadius: 3,
                      borderTop: "3px solid " + color,
                      px: 2,
                      py: 1.75,
                      display: "flex",
                      flexDirection: "column",
                      gap: 1.4,
                      boxShadow: "0 4px 14px rgba(15,23,42,.04)",
                    }}
                  >
                    <Stack direction="row" gap={1.5} alignItems="center">
                      <Avatar
                        sx={{
                          width: 44,
                          height: 44,
                          fontWeight: 700,
                          fontSize: 16,
                          bgcolor: color,
                          color: "#fff",
                        }}
                      >
                        {initials.toUpperCase()}
                      </Avatar>
                      <Box
                        sx={{ minWidth: 0, overflowWrap: "anywhere", flex: 1 }}
                      >
                        <Typography fontWeight={700} lineHeight={1.35}>
                          {name}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {user.email}
                        </Typography>
                      </Box>
                      <Typography variant="caption" color="text.secondary">
                        #{user.id}
                      </Typography>
                    </Stack>
                    {!!user.specialties?.length && (
                      <Stack direction="row" gap={0.75} flexWrap="wrap">
                        {user.specialties.map((skill) => (
                          <Chip
                            key={skill}
                            size="small"
                            label={spanish(specialties[skill] || skill)}
                            sx={{ bgcolor: alpha(color, 0.1) }}
                          />
                        ))}
                      </Stack>
                    )}
                    {editable && (
                      <Stack
                        direction="row"
                        justifyContent="flex-end"
                        gap={1}
                        sx={{
                          mt: "auto",
                          pt: 1,
                          borderTop: 1,
                          borderColor: "divider",
                        }}
                      >
                        {(!user.level || user.level === "junior") &&
                          onRecord && (
                            <Button
                              size="small"
                              disabled={looking}
                              startIcon={<WorkspaceIcon icon={LuFolderOpen} />}
                              onClick={() => onRecord(user)}
                            >
                              Expediente
                            </Button>
                          )}
                        {onEdit && (
                          <Button
                            size="small"
                            startIcon={<WorkspaceIcon icon={LuPencil} />}
                            onClick={() => onEdit(user)}
                          >
                            Editar
                          </Button>
                        )}
                      </Stack>
                    )}
                  </Paper>
                );
              })}
            </Box>
          </Stack>
        );
      })}
    </Stack>
  );
}
