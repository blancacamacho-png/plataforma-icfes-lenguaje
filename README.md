# Plataforma ICFES de Lenguaje — Lectura Crítica (6° a 11°)

Aplicación web **tipo ICFES** para que una docente de español evalúe a sus estudiantes de **6° a 11°**
con pruebas de opción múltiple (A, B, C, D), alineadas a los **Estándares Básicos de Competencias del
Lenguaje (MEN)** y a las **competencias de Lectura Crítica del ICFES Saber 11**.

## Qué incluye

- 👩‍🏫 **Panel docente** con acceso por contraseña.
- 👥 **Gestión de estudiantes por curso** (ej. 601, 602, 701, 801): agregar, editar, eliminar, cargar
  varios a la vez (CSV/Excel) y **generar un código de acceso único** para cada estudiante.
- 📝 **Creación de pruebas** por grado, grupo y período, con preguntas de opción múltiple,
  **texto/estímulo, video (YouTube) y documento de lectura (PDF o imagen)**, respuesta correcta y explicación.
- 🔀 **Preguntas en orden aleatorio** para cada estudiante (dificulta la copia).
- ⏱️ **Tiempo límite por pregunta** (configurable, con cuenta regresiva).
- 📊 **Resultados en tiempo real**: promedio general, por grado, por curso y por período; lista de entregas
  que se actualiza automáticamente cuando un estudiante termina.
- ⚙️ **Períodos configurables**: 3 trimestres o 4 períodos (o como tu colegio los maneje).
- 🎓 **Acceso de estudiantes** solo con su código personal.

## Requisitos

Solo necesitas **Node.js** (versión 16 o superior). No se instala ninguna librería externa.

- Verifica si tienes Node: abre una terminal y escribe `node --version`.
- Si no lo tienes, descárgalo gratis de <https://nodejs.org> (versión LTS).

## Cómo ejecutarla (en tu computador)

1. Abre una terminal en la carpeta del proyecto (`plataforma-icfes`).
2. Escribe:

   ```bash
   node server.js
   ```

3. Verás en la terminal la dirección. Abre en tu navegador:

   ```
   http://localhost:3000
   ```

   - Si quieres otro puerto: `PORT=8080 node server.js` (Linux/Mac) o `set PORT=8080 && node server.js` (Windows).

### Primera vez

Al abrir la página por primera vez verás una **pantalla de configuración inicial** donde defines:
- el nombre de la institución y tu nombre,
- una contraseña (mínimo 6 caracteres),
- los períodos académicos (uno por línea),
- el tiempo por defecto para cada pregunta.

Después de crearla, inicia sesión con esa contraseña.

> La plataforma carga automáticamente **6 pruebas de ejemplo** (una por grado) y 3 estudiantes de
> ejemplo para que puedas probarla de inmediato. Puedes borrarlos y crear los tuyos.

## Cómo usarla

### 1. Crear estudiantes
Ve a **👥 Estudiantes** → **+ Agregar** y escribe nombre, apellido, grado y **grupo** (ej. `01`).
La plataforma genera un código automáticamente y te lo muestra para que se lo entregues. El grupo se
combina con el grado para formar el **curso** (grado 6 + grupo 01 = **601**).

Para cargar un grupo completo, usa **Cargar varios (CSV)** y pega una lista con una fila por estudiante
en el formato `Nombres, Apellidos, Grado, Grupo` (el grupo es opcional). También puedes copiar desde Excel:

```
Valentina, Gómez, 6, 01
Andrés, Pérez, 6, 02
Santiago, Rodríguez, 8, 01
```

Cada estudiante tiene un **código único** (ej: `K7M2QX`). Puedes copiarlo 📋, regenerarlo 🔁 o eliminar
al estudiante 🗑️ desde la lista.

### 2. Crear una prueba
Ve a **📝 Pruebas** → **+ Nueva prueba**:
- Título, grado, **grupo** (opcional; vacío = todos los grupos del grado), período, tiempo por pregunta
  e intentos permitidos.
- Estado: *Borrador* (no visible), *Publicada* (visible para los estudiantes) o *Cerrada*.
- Agrega las preguntas: texto/estímulo (opcional), **video de YouTube** (opcional), **documento de
  lectura PDF o imagen** (opcional, máx. 5 MB), enunciado, 4 opciones (marca la correcta), explicación,
  competencia (literal/inferencial/crítico) y eje del Estándar.

Las preguntas se muestran a cada estudiante en **orden aleatorio**. Puedes **Publicar** o **Cerrar**
una prueba en cualquier momento.

### 3. Los estudiantes presentan
El estudiante entra a la página, elige **Soy estudiante**, escribe su código y ve las pruebas
publicadas para su grado. Cada pregunta tiene una **cuenta regresiva**: si el tiempo se agota, la
prueba avanza sola. Al final ve su puntaje y (si lo habilitaste) la revisión de respuestas.

### 4. Ver resultados en tiempo real
En **📊 Resultados** ves:
- Promedio general, total de estudiantes, pruebas y entregas.
- Promedio **por grado** y **por período**.
- Las últimas entregas, que **se actualizan solas** cuando un estudiante termina (tiempo real).

Puedes filtrar los resultados por una prueba específica.

### 5. Configuración
En **⚙️ Configuración** cambias el nombre de la institución, los períodos, el tiempo por pregunta, los
intentos por defecto, si se muestran las respuestas al final y la contraseña.

## Para que los estudiantes entren desde internet (fuera del colegio)

Ejecutar en `localhost` solo funciona en el computador que corre la app. Para que tus estudiantes
entren desde sus casas o celulares necesitas **publicar** la app en internet. Opciones comunes:

1. **Servicio de hosting Node** (Render, Railway, Fly.io, VPS). Subes esta carpeta y configuras el
   comando de inicio `node server.js`. Te darán una URL pública como `https://tuapp.onrender.com`.
2. **Un computador del colegio con IP pública o VPN** para la red institucional.

> ⚠️ **Importante:** la aplicación guarda todo en un único archivo: **`data/store.json`**. Haz copias
> de seguridad de ese archivo con frecuencia (contiene estudiantes, códigos, pruebas y resultados).

## Variables de entorno útiles (para hosting)

Puedes configurar estas variables en Render/Railway (Settings → Environment):

- **`DATA_DIR`**: ruta donde se guardan los datos (para usar un disco persistente). Ej: `/var/data`.
- **`TEACHER_PASSWORD`**: si la defines, la contraseña de la docente se ajusta a ese valor al arrancar.
  Útil para restablecer la contraseña si la olvidas. Ej: `Blanca@35`.

## Estructura del proyecto

```
plataforma-icfes/
├── server.js            # Servidor principal (API + tiempo real)
├── lib/
│   ├── store.js         # Persistencia de datos (archivo JSON)
│   └── seed.js          # Contenido de ejemplo (6 pruebas alineadas a la malla)
├── public/              # Interfaz web
│   ├── index.html       # Página de inicio
│   ├── admin.html       # Panel docente
│   ├── student.html     # Interfaz del estudiante
│   ├── app.css          # Estilos
│   └── js/              # Lógica del cliente
├── data/store.json      # Tus datos (se crea al ejecutar)
├── malla-curricular.md  # Marco normativo y contenidos por grado
└── README.md            # Esta guía
```

## Preguntas frecuentes

**¿Olvidé mi contraseña?** Detén el servidor, abre `data/store.json`, elimina el valor de
`passwordHash` (déjalo como `null`), guarda y vuelve a ejecutar `node server.js`. Se te pedirá crear
una contraseña nueva (no se borran tus datos).

**¿Puedo duplicar una prueba?** Edita una prueba existente, cambia el título y guarda como una nueva
(por ahora la edición sobrescribe; para duplicar, crea una nueva y copia las preguntas).

**¿Un estudiante puede repetir la prueba?** Depende de los "intentos permitidos" de cada prueba (1 por
defecto). Puedes cambiarlo en el editor de la prueba o en Configuración.
