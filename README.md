# Tramo

Panel de despacho y seguimiento de entregas de última milla en la Ciudad de Buenos Aires. Un comercio puede preparar un pedido, asignar un repartidor y registrar la entrega. El destinatario consulta el recorrido con un enlace que puede abrir desde el celular.

[Probar la demo en Netlify](https://tramo-seguimiento-entregas.netlify.app/) · [Pruebas en GitHub Actions](https://github.com/AlanGarcilazo/tramo-seguimiento-entregas/actions/workflows/verify.yml)

## Probalo en dos minutos

1. Entrá al panel y elegí **Nuevo envío**. Usá un destinatario y una dirección ficticios.
2. En la ficha, elegí un repartidor y tocá **Asignar**. Abrí **Ver seguimiento** en otra pestaña, o copiá el enlace a un segundo navegador.
3. Desde el despacho, tocá **Iniciar reparto** y después **Confirmar entrega**. En el enlace del destinatario, tocá **Actualizar** o esperá la actualización automática.
4. Para ensayar una entrega fallida, elegí **Registrar incidencia** durante el reparto. El motivo queda en el historial y el comercio puede volver a asignar el envío.

Cada navegador recibe un despacho propio durante siete días, con doce pedidos y cuatro repartidores ficticios. El mapa agrupa los envíos activos por barrio. Al seleccionar un punto podés ver los pedidos correspondientes.

## Ejecutarlo en tu computadora

Se necesita Node.js 24 o superior. En Windows, descargá el [paquete compilado de la versión 1.0](https://github.com/AlanGarcilazo/tramo-seguimiento-entregas/releases/tag/v1.0.0), descomprimilo y abrí **Iniciar-Tramo.cmd**. El paquete incluye el frontend y la base embebida y puede ejecutarse sin conexión. Si abrís el mismo lanzador desde el código fuente, la primera vez instala las dependencias y compila el frontend.

Para trabajar sobre el código en cualquier sistema:

```sh
npm ci
npm run dev
```

El panel y la API comparten `http://127.0.0.1:4320`. Para probar la compilación de producción, ejecutá `npm run build` y después `npm start`. Por defecto el servidor guarda los datos en `.local/data` con PGlite, una distribución de PostgreSQL embebida. Para usar tu servidor PostgreSQL, copiá `.env.example` a `.env` y completá `DATABASE_URL`. El arranque aplica el esquema pendiente.

## Arquitectura

| Capa | Implementación |
| --- | --- |
| Interfaz | Next.js con App Router y TypeScript. El panel, los envíos, el equipo y el seguimiento público se exportan como páginas estáticas. |
| Estilos | Tailwind CSS, componentes accesibles con diálogos nativos, fuentes alojadas con la aplicación y un mapa SVG propio. |
| Estado remoto | TanStack Query sincroniza fichas, tablero y seguimiento. Las mutaciones actualizan el caché al recibir la respuesta del servidor. |
| API | Express sobre Node.js. La misma aplicación atiende HTTP local y las funciones de Netlify. |
| Persistencia | PostgreSQL en Neon para la demo. SQL parametrizado, migración versionada e índices por despacho y envío. |
| Verificación | Node Test Runner, PostgreSQL en CI, PGlite y pruebas de navegador con Playwright. |

### Decisiones para explicar en una entrevista

- **Dos operadores abren la misma ficha.** Cada cambio indica la versión del envío que vio el operador. La API bloquea la fila dentro de una transacción, compara la versión y devuelve `409` si quedó desactualizada. Una entrega confirmada conserva el historial y cierra el recorrido.
- **Un operador hace doble clic o pierde la conexión.** La creación del envío y cada cambio de estado llevan un identificador de operación. Al reintentar el mismo comando, la API reconoce la operación original y evita duplicar el envío o el evento. La numeración se asigna dentro de la transacción de cada despacho.
- **El destinatario abre el enlace.** Recibe un código aleatorio por envío. El endpoint público devuelve estado, barrio, fecha, franja horaria e historial. El domicilio, el nombre, la referencia del pedido y el repartidor quedan en la ficha del comercio. La API delimita cada despacho mediante una cookie HttpOnly cuya huella se guarda en PostgreSQL.
- **Un reparto falla.** Se registra el motivo como un evento. Al reintentar la entrega, el historial conserva la incidencia y la nueva asignación.

## Verificación y despliegue

```sh
npm test
npm run build
npx playwright install chromium
npm run test:browser
```

Las pruebas HTTP cubren aislamiento de despachos, caducidad, privacidad del enlace, reintentos y operaciones simultáneas. Las pruebas de navegador recorren la creación y entrega, la incidencia y el reintento, los filtros del mapa y la gestión de repartidores en una pantalla móvil. Para ejecutar la suite HTTP contra PostgreSQL, definí `TEST_DATABASE_URL` con una base de pruebas dedicada.

Netlify sirve `web/out` y reescribe `/api/*` hacia Express. El proyecto requiere `DATABASE_URL` como secreto del contexto de producción, disponible durante la compilación y la ejecución de funciones. La compilación aplica la migración y una función programada elimina las sesiones vencidas. Los archivos de entorno locales se excluyen de Git.

Proyecto de portfolio de Alan Garcilazo. Los pedidos, contactos y movimientos de la demo son ficticios.
