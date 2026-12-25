# @erdy/diagram

The ER diagram of an [Erdy](https://github.com/trafiio/erdy) schema, shared
by the web app (`yml-erd`) and the VS Code extension. Both include this
repository as a git submodule and use it as an npm workspace; it is not
published to npm, so hosts compile the TypeScript sources themselves.

| Import | What it is |
|---|---|
| `@erdy/diagram` | `Diagram`, `useLayout` |
| `@erdy/diagram/locale` | `DiagramLocale`, the language of the diagram |
| `@erdy/diagram/model` | pure logic: geometry, layout, SVG, focus, `locate` |
| `@erdy/diagram/thumbnail`, `/menu` | small parts, without React Flow |
| `@erdy/diagram/theme.css`, `/diagram.css` | colours and base controls, then the diagram |

Wrap `Diagram` in `ReactFlowProvider` and `DiagramLocale`, and load
`@xyflow/react/dist/style.css` before the two stylesheets.

## Development

```
npm ci
npm test
npm run typecheck
```

Keep accounts, storage and routing out of this package. All code is in
English; user-facing text goes in the three files of `src/locales/`.

To use a change in a host, merge it here, then update the submodule there:

```
git submodule update --remote packages/diagram
```

## Licence

[Apache-2.0](LICENSE). The licence does not grant the right to use the Erdy
name or icon for your own product.
