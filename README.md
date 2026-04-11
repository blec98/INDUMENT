# INDUMENT - Sitio Web Académico

Proyecto estático con Node y `npm` para presentar a la empresa INDUMENT, incluyendo Home, Nosotros y Contacto/Cotización con validación de formulario y registro local de solicitudes.

## Requisitos

- Node.js 20 o superior
- `npm.cmd` en Windows

## Ejecución

```bash
npm.cmd start
```

El sitio quedará disponible en `http://localhost:3000`.

## Importante Para La Revisión

- Si se abre `index.html` directamente en el navegador, el sitio permite revisar la estructura, el diseño, la navegación y las validaciones visuales del formulario.
- Para probar el formulario al 100% y verificar el envío con confirmación, se debe ejecutar `npm.cmd start`, ya que el proyecto utiliza el endpoint local `POST /api/contacto`.
- En otras palabras: el sitio puede visualizarse como páginas HTML estáticas, pero el envío real del formulario requiere que el servidor esté activo.

## Estructura

- `index.html`: página principal con servicios, trabajos realizados y empresas de respaldo.
- `nosotros.html`: historia, misión y visión de la empresa.
- `contacto.html`: formulario de contacto y cotización.
- `css/style.css`: estilos responsive y accesibles.
- `js/main.js`: validaciones del formulario y manejo del envío.
- `images/`: recursos visuales del sitio.
- `data/solicitudes.json`: almacenamiento local de solicitudes enviadas.
- `server.js`: servidor estático y endpoint `POST /api/contacto`.

## Funcionalidad del formulario

- Valida RUT chileno.
- Valida campos obligatorios.
- Exige nombre de empresa cuando el solicitante representa a una empresa.
- Muestra confirmación al usuario.
- Guarda cada envío en `data/solicitudes.json`.

😺 Bernardo Cárdenas (Blec98)
