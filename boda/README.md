# Marlen y Galiaskar — Invitación privada

Aplicación independiente. GitHub Pages sirve los accesos /boda/ y /boda/gestion/. Cloudflare gestiona las sesiones y los datos. No guardar secretos ni listados en este repositorio.

- Invitación: /invitacion (código individual; los enlaces personales usan un fragmento URL y se limpian tras validar).
- Administración: /gestion.
- Vista previa (solo sesión admin): /invitacion?preview=1.
- La raíz devuelve 404, sin navegación pública ni indexación.
- Base de datos D1 dedicada: `boda-marlen-galiaskar`.
- Códigos aleatorios de 80 bits: hash SHA-256 para búsqueda, copia cifrada AES-GCM para que el panel permita recuperar el enlace. Sesiones opacas en cookies HttpOnly, SameSite=Strict, Secure. Revocación al regenerar código.
- Autorización en servidor, límite de intentos y control de origen. Sin datos reales de ejemplo.
- Gestión de participantes, RSVP individual y editable, mesas con capacidad, exportación CSV, ajustes de fecha y direcciones, código de vestimenta y música mediante archivo privado de hasta 6 MB (MP3, M4A, OGG, WAV) o URL HTTPS de un archivo autorizado.
- Reproducción de música al pulsar el botón Abrir el sobre (no se fuerza reproducción sin gesto del usuario).

## Configuración
1. Crear una base D1 dedicada y ejecutar `schema.sql`.
2. Ejecutar `node build.mjs`; produce `worker.mjs` con los recursos estáticos y tipografía incorporados.
3. Crear un Worker independiente, subir el módulo `worker.mjs`, vincular D1 como `DB`. No usar el Worker de EtimOs.
4. Definir `CODE_KEY` como secreto aleatorio de longitud mínima 32 caracteres. Conservar este secreto: cambiarlo impide recuperar los códigos existentes.
5. Definir `ADMIN_PASSWORD` como secreto (12 caracteres mínimo, se recomienda 20 o más). Nunca añadirlo al código o GitHub. Las sesiones admin caducan a las 8 horas.
6. Activar el subdominio workers.dev del Worker (o un dominio propio, si se autoriza).
7. Acceder a /gestion, introducir la contraseña configurada, probar una invitación personal antes de compartir.

## Pruebas
`node test.mjs` necesita Node 24, Playwright y Chromium. Usa SQLite local en memoria con adaptador D1 simulado. No conecta a datos de producción. Para ejecutar solo las pruebas API: `API_ONLY=1 node test.mjs`.
Tipografía Cormorant Garamond, licencia SIL OFL incluida.
