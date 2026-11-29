# nicovegasr.com

**[Ver la arquitectura →](https://nicovegasr.github.io/nicovegasr-blog/)** · mapa generado desde el código en cada push a `main` (`npm run architecture`).

Sitio personal y blog técnico bilingüe de Nicolás Vegas Rodríguez. Está construido como un sitio estático con Astro y se publica en español e inglés.

## Desarrollo

Requiere Node.js 22.12 o superior.

```bash
npm install
npm run dev
```

## Verificación

```bash
npm run format     # Prettier; `lint` falla si algo está sin formatear
npm run lint
npm run typecheck
npm run test:run
npm run build
npm run test:e2e   # Playwright; la primera vez: npx playwright install chromium
```

`test:e2e` compila siempre este checkout. Para reutilizar un servidor ya levantado en el puerto 4330, usa `PLAYWRIGHT_REUSE_SERVER=1 npm run test:e2e`; para ejecutar en otro puerto (por ejemplo, en paralelo con otro worktree), `PLAYWRIGHT_PORT=4331 npm run test:e2e`.

CI (GitHub Actions) ejecuta todo lo anterior en cada push a `main` y en cada pull request.

## Documentación

- [Arquitectura técnica](docs/technical/architecture.md)
- [Guía de estilo](docs/design/styleguide.md)
- [Deuda técnica](docs/technical/technical-debt.md)

La producción audiovisual (vídeos, guía de imágenes, voz) vive en un repositorio
privado aparte (`blog-studio`) que se trabaja junto al blog, fuera de este repo.

## Stack

- Astro 7 y TypeScript en modo estricto
- Content Collections, Zod y Markdown
- i18n nativo de Astro para español e inglés
- CSS nativo con tokens y temas claro/oscuro
- RSS y sitemap

## Licencia

Contenido y código reservados. No se permite su reutilización sin autorización.
