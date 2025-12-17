# APIs e Integración — PokéGame

## Autenticación
- Se usa Bearer token (JWT) en header `Authorization: Bearer <token>`.
- El token se obtiene al hacer `POST /auth/login`.
- En responses 401/403, el frontend debe invalidar sesión local y pedir re-login.

## Endpoints relevantes
- `POST /auth/login` → { username, password } → { token, username }
- `GET /usuarios/{username}/pokemons` → lista de pokémons del usuario (auth requerido)
- `POST /usuarios/{username}/pokemons` → guarda pokemon capturado (auth requerido)

## Contratos (ejemplos)
- Guardar captura (request):
  ```json
  { "id": 25, "nombre": "pikachu", "urlImagen": "https://.../25.png" }
  ```
- Respuesta lista (ejemplo):
  ```json
  [ { "id": "163456-123", "originalId": 25, "currentId": 25, "nombre": "pikachu", "urlImagen": "...", "level": 5, "xp": 0, "inTeam": true } ]
  ```

## Manejo de errores
- 401: El token no es válido o expiró. El cliente debe borrar credenciales y redirigir a `/pages/login`.
- 403: Acceso no permitido — comportamiento similar a 401.
- 404: Recurso no encontrado; mostrar mensaje amigable.
- 429/5xx: Reintentar con backoff o mostrar mensaje de error al usuario.

## Flujos de integración
1. Login → almacenar `token` y `currentUser` en cookie/localStorage.
2. Llamadas autenticadas usan header `Authorization`.
3. Guardar captura: frontend POST a `/usuarios/{username}/pokemons` y en caso de 201 actualizar UI localmente.

## Notas de despliegue
- En entornos de producción usar variables de entorno para la URL del backend.
- Habilitar CORS para el dominio donde corre el frontend.

---

(Documento de integración básico — adaptar según el backend real.)
