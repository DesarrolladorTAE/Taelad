# Tecnologías Administrativas ELAD · Enterprise Minimal UI

## Alcance

La aplicación usa React 18, TypeScript, Vite, React Router 6 y Material UI 5 con Emotion. En `src/App.tsx`, las rutas bajo `/superadmin` reciben `workspaceTheme`. El sitio público y el panel de clientes conservan `getTheme`. Las rutas directas de MiTienda y timbrado reciben el tema aunque se monten fuera de Shell.

El panel selecciona vistas en `src/pages/Superadmin/panel.tsx`. Shell conserva la clave `superadmin_view` y consulta el perfil mediante `usersApi.getMe`. La búsqueda recorre las entradas del menú. Antes de añadir una entrada, comprueba que la vista existe y que respeta las reglas de acceso del servicio. El menú no autoriza operaciones.

## Tokens

La fuente de valores es `src/pages/Superadmin/workspaceTheme.ts`. Usa las claves de la paleta MUI en sx para que los modos claro y oscuro se actualicen juntos.

| Uso | Claro | Oscuro | Clave |
| --- | --- | --- | --- |
| Fondo | #F7F8FA | #101114 | background.default |
| Panel | #FFFFFF | #181A1F | background.paper |
| Cabecera de tabla | #F1F3F5 | #20232A | secondary de tokens |
| Separador | #E5E7EB | #2C3038 | divider |
| Texto | #17212E | #F1F5F9 | text.primary |
| Ayuda | #64748B | #A1A1AA | text.secondary |
| Enlace | #086BC1 | #60A5FA | primary.main |
| Selección | #EFF6FF | #192C44 | action.selected |
| Acción principal | #17212E | #E5E7EB | button de tokens |
| Identidad | #CD8308 | #D99A32 | gold de tokens |

Usa `PanelBrand` en los dos paneles. Mantén el nombre completo y deja crecer el encabezado al ampliar el texto. Reserva el dorado para la marca. Usa Inter a 14 px para lectura y Plus Jakarta Sans para títulos e indicadores. App solicita ambas familias a Google Fonts al entrar al panel. Sin conexión se usan fuentes del sistema. Conserva números tabulares y formatos monetarios de cada servicio.

## Composición

Usa el encabezado de Shell de 64 px y su área desplazable. El menú de escritorio mide 248 px o 72 px en escritorio. Por debajo de 900 px se abre sobre el contenido. Ctrl o Cmd + K abre la búsqueda. La campana enfoca la sección de alertas del dashboard.

Importa desde `src/pages/Superadmin/components/WorkspaceUI.tsx`. Ejemplo dentro de una vista con datos ya cargados

```tsx
<PageHeader title="Usuarios" description="Consulta y administra las cuentas."
  actions={<Button variant="contained" onClick={crear}>Crear usuario</Button>} />
<MetricCard title="Cuentas" value={total} icon={<People />} />
<TableRegion label="Usuarios">
  <Table>
    <TableHead>{encabezado}</TableHead>
    <TableBody>{filas}</TableBody>
  </Table>
</TableRegion>
<AppDrawer open={editando} onClose={cerrar} label="Editar usuario">
  <DialogTitle>Editar usuario</DialogTitle>
  <DialogContent>{formulario}</DialogContent>
  <DialogActions>{acciones}</DialogActions>
</AppDrawer>
```

- Usa una separación de 16 a 24 px entre bloques. Las tarjetas tienen borde de 1 px y radio de 12 px.
- TableRegion proporciona desplazamiento local y una región etiquetada. Cada módulo conserva orden, filtros, paginación y acciones según su contrato. Evita recortar columnas. Mantén las tarjetas móviles donde ya existan.
- Usa TextField con label, required, error y helperText según la validación real. AppDrawer mide 560 px de forma predeterminada y ocupa el ancho móvil. Usa AppDialog para confirmar acciones breves.
- Usa Button contained para guardar, outlined para acciones secundarias, text para navegación y color error para borrar. Durante una operación deshabilita el envío y muestra progreso.
- Usa Chip con texto explícito y color semántico. Comunica el éxito con Snackbar y los errores que requieren intervención con Alert. Distingue carga, falta de datos y cero.
- Usa iconos Lucide mediante WorkspaceIcon en navegación. Añade aria-label a controles sin texto. Conserva foco visible, Escape y movimiento reducido.

## Verificación

Ejecuta `npm test` y `npm run build`. Revisa ambas paletas a 360, 768, 1024 y 1440 px, con teclado y zoom al 200 %. Verifica que el foco regrese al cerrar formularios, que los importes largos se lean completos y que los permisos, filtros y acciones se conserven con una sesión de prueba. Revisa los estilos sx locales de cada módulo antes de dar por terminada su migración.

## Catálogo de Sistemas

- Usa `src/services/systems.ts` con el cliente Axios autenticado. Los permisos efectivos llegan desde `useSystemsAccess` al montar el panel. No deduzcas las capacidades a partir del rol local.
- La vista `sistemas` en Superadmin y `/panel/sistemas` reutilizan la tabla con logos y acciones por icono. El enlace `/admin` del inicio de sesión redirige a la segunda. Solo Superadmin muestra los accesos internos heredados. Al integrar otra plataforma comprueba su slug y su destino en `destination`.
- El servidor filtra, pagina y procesa la papelera. Conserva los cambios parciales y evita reenviar el slug cuando no se modifica. La administración de permisos requiere `manage_permissions`. El reemplazo envía la lista completa y quitar la consulta vacía la lista.
- En la barra lateral usa `/logoTAE.png` en blanco sobre grafito y oscurecido por CSS sobre blanco. Para la marca completa usa `/tae.png` con transparencia. No dependas del directorio anterior `/logo`.

## Componentes de administración

La galería **Component Showcase** se abre en `/superadmin/componentes` con `npm run dev`. La importación dinámica se protege con `import.meta.env.DEV`. Sus datos son ejemplos locales. No hay operaciones de catálogo reales en las demostraciones.

### Guía de archivos

| Archivo en src/pages/Superadmin | Responsabilidad |
| --- | --- |
| workspaceTheme.ts | Paletas, espaciado de 8 px, niveles de superposición, transición y estilos de Material UI |
| ui/controls.tsx | AppButton, AppIconButton, ActionMenu y primitivas MUI para pestañas, navegación y estados |
| ui/forms.tsx | FormField, entradas especializadas, FormGrid, FormSection, FormActions, ImageUpload y FilePreview |
| ui/DataTable.tsx | Columnas declarativas, datos locales y paginación remota |
| ui/dialogs.tsx | AppDialog, variantes, proveedor y useDialog |
| ui/feedback.tsx | AppAlert, estados, esqueletos, NotificationCenter, proveedor y useToast |
| ui/Playground.tsx | Pruebas visuales en desarrollo |
| components/WorkspaceUI.tsx | PageHeader, MetricCard, TableRegion, AppDrawer y adaptador Lucide |
| components/Sistemas.tsx y SystemDialogs.tsx | Tabla remota y modales de catálogo y permisos |
| components/Usuarios.tsx y TablaServices.tsx | Avisos del proveedor y confirmación de bajas |
| components/Shell.tsx | Transición de la navegación |
| components/Blogs/BlogRichTextEditor.tsx | Editor de texto enriquecido existente con TipTap |

`src/App.tsx` monta los proveedores y la galería. `src/pages/users/components/Shell.tsx` aplica el tema administrativo al catálogo compartido. `src/services/systems.ts` centraliza el contrato de archivos. Las verificaciones de interacción se encuentran en `ui/ui.test.tsx` y `components/Sistemas.test.tsx`. No se requieren dependencias nuevas.

### Controles y formularios

- Elige entre primary, secondary, outline, ghost, soft, brand, destructive y link. Los tamaños xs, sm, md, lg y xl parten de 28, 32, 40, 44 y 48 px. Los controles táctiles reservan al menos 44 px. Usa loading durante una operación y asigna aria-label a botones de icono.
- FormField admite los atributos de TextField y añade scale, description, loading, validated, readOnly, leading y trailing. Las alturas compact, standard y large parten de 36, 42 y 48 px. Las etiquetas y ayudas deben identificar el campo y cómo corregirlo.
- FormGrid apila los campos por debajo de 600 px. Usa dos columnas desde ese ancho. FormSection separa secciones con 32 px y permite una descripción lateral. Conserva el estado de los datos hasta recibir confirmación de la API.
- Para una imagen nueva usa ImageUpload. Los enlaces públicos de Sistemas admiten HTTP y HTTPS. Las referencias de logotipo externas requieren HTTPS. La validación del servidor es definitiva.

### Diálogos, paneles y avisos

Usa un modal centrado para operaciones breves. Los tamaños xs, sm, md, lg, xl y xxl corresponden a 360, 420, 560, 720, 960 y 1200 px. Existe también fullscreen. El contenido tiene desplazamiento propio dentro de un límite de 90dvh en el modo normal. Las transiciones de entrada y salida duran 200 y 150 ms. Los modales mantienen el foco y ofrecen confirmación de descarte cuando dirty es verdadero.

```tsx
const dialog = useDialog();
const toast = useToast();

async function confirmarBaja() {
  const resultado = await dialog.delete({
    title: "Enviar a la papelera",
    description: nombre + " saldrá del catálogo. Se conservarán sus blogs.",
    size: "sm",
    onConfirm: async () => { await eliminar(id) },
  });
  if (resultado === "confirm") toast?.success("Registro enviado a la papelera.");
}
```

El resultado puede ser confirm, cancel o close. Si onConfirm rechaza su promesa se mantiene el diálogo abierto. La variante criticalDelete comprueba la frase indicada mediante phrase. Usa processing o progress mientras dure una tarea y llama a dialog.close() al terminar. Los formularios usan formId para conectar el botón de guardado con el formulario. La función onSubmit conserva el control del guardado y del cierre.

```tsx
<FormDialog title="Editar registro" formId="registro" dirty={modificado}
  busy={guardando} onClose={cerrar}>
  <form id="registro" onSubmit={guardar}>
    <FormGrid>
      <FormField required label="Nombre" name="name" error={!!error} helperText={error}/>
    </FormGrid>
  </form>
</FormDialog>
```

Para flujos extensos se mantienen AppDrawer, FormDrawer, DetailDrawer y FilterDrawer. Abren por la derecha en 240 ms, admiten 360, 480, 560 o 720 px y ocupan todo el ancho en móvil. Se usan DialogTitle, DialogContent y DialogActions en su interior.

Los avisos success, info, warning y error duran 3, 4, 5.5 y 7 segundos. Para errores críticos usa `toast?.error(mensaje, { persistent: true })`. Para operaciones largas usa promise o conserva el identificador devuelto por loading para update. Usa undo únicamente si la operación es reversible. Se muestran hasta tres avisos y se pausa el cierre con cursor o foco. Evita duplicar el éxito en un modal y un aviso.

### Tablas

```tsx
<DataTable label="Catálogo" rows={registros} id={fila => fila.id}
  columns={[
    {key:"name", label:"Nombre", value:fila=>fila.name, render:fila=>fila.name},
    {key:"total", label:"Importe", align:"right", value:fila=>fila.total,
      render:fila=>moneda.format(fila.total)}
  ]}
  actions={fila=>puedeEditar && <Button onClick={()=>editar(fila)}>Editar</Button>}
/>
```

El modo local usa value para buscar y ordenar. El modo remoto recibe server con page (base 1), per_page, total, search y change. La búsqueda espera 300 ms por defecto. Sistemas no envía ordenamiento al servidor, pues el contrato no lo especifica. Usa filters y advanced para controles adicionales, filter para el predicado local y refresh para reintentar. bulk recibe la selección de la página actual. exportRows recibe las filas disponibles y solo debe ofrecerse cuando exista una exportación válida. Usa expand para contenido desplegable y fixed en la primera columna si procede.

Las filas parten de 40, 52 o 64 px según la densidad. El contenido puede aumentar la altura. En móvil las etiquetas acompañan a los valores y las acciones se agrupan debajo del registro. Los módulos con tablas especializadas mantienen sus interacciones y reciben el tema global.

### Contrato de logos

La tabla muestra el logo junto al nombre con carga diferida e iniciales de respaldo. La tabla, el detalle y la edición leen logo_url sin cabecera de autorización en la imagen. El alta con archivo usa POST multipart. El reemplazo aislado usa POST en /{id}/logo. Al combinar archivo y otros campos, POST en /{id} incluye _method=PATCH. El navegador establece el separador multipart. Nunca combines logo y logo_path. Para retirar la URL pública, JSON envía null y multipart envía un campo vacío según la conversión estándar de Laravel. Desvincular usa DELETE en /{id}/logo con permiso update. No borra recursos externos.

### Alcance de validación

Las pruebas de integración del cliente simulan el servidor. El repositorio no incluye tests/Feature/SystemCrudTest.php ni un script de lint. Verifica en una instancia aislada el procesamiento de archivos y las asignaciones de permisos. El tema común cubre el panel administrativo, aunque algunos módulos conservan componentes especializados y estilos locales. No se ha verificado cada pantalla con una sesión real.
