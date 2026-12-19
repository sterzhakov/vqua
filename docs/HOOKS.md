# Functional components in Vqua 2.0

Declare a plain function at module level and use `html.h(View, props, children)`
to build its template node. Pass children as an array. The function receives
props, including Vqua's `props.childs`, and returns ordinary Vqua templates.
Vqua matches component identity by function reference, so declare functions
outside other component bodies when their state should survive updates.

The beta adapter `functional(view)` and its `View.v(props, ...children)`
entry point are still available.

## Migrating a class component

Starting with `2.0.0-rc.1`, `require('vqua').Component` is no longer exported.
Replace `class View extends Component` with `function View(props) { … }`.
At call sites, use `html.h(View, props, children)` in place of
`View.v(props, ...children)`. The CommonJS entry point continues to export
`html` and `render` alongside the new API.

| Class component | Functional component |
|---|---|
| `this.props.title` | Read `title` from the props argument. |
| `this.state.count` and `this.setState` | Use `const [count, setCount] = useState(0)`. |
| `afterMount` with `beforeUnmount` for one subscription | Call `useEffect` with `[]` and return a cleanup function. |
| `afterUpdate` for a subscription tied to props | List the values the subscription depends on in the effect. |

`useState` accepts an initial value or an initializer function. The setter has
stable identity and accepts the next value or a function of the previous value.
Each setter replaces its own value and applies DOM updates synchronously.
Setting the same value by `Object.is` skips the update. A setter retained after
the component is removed has no effect.

`useEffect(setup, dependencies)` runs after a successful client DOM update
in a microtask. With `[]` it runs once per mounted instance. With omitted
dependencies it runs after committed renders, which may coalesce before the
microtask. With a dependency list it compares entries using `Object.is`.
Cleanup runs before re-setup and when the component unmounts. Effects skipped
by SSR first run on the client after hydration.

Keep hooks at the top level and in the same order on every render. Vqua supports
synchronous state updates and this effect queue. Automatic state batching, React
interoperability, and public TypeScript declarations are outside this release candidate.

## Examples

- [Counter](../examples/counter.js) uses a state hook and a functional updater.
- [Resize subscription](../examples/effect.js) uses an effect with cleanup.
- [Todo SSR](../packages/vqua-todo-ssr/build/components/Todo.js) and
  [SSR boilerplate](../packages/vqua-boilerplate-ssr/build/containers/WelcomeContainer.js)
  render functional components on the server and client.

The release candidate tag identifies the local-source release. Repository commands resolve
the packages directly. Historical standalone builds and npm publishing are
separate from this preview.

## DOM refs

`useRef(initialValue)` returns a stable object with a mutable `current` property.
Changing that property does not trigger a render. Pass the object as a DOM tag's
`ref` to access the element after mount or hydration. Vqua clears the ref when
the element is removed or when the tag stops using that ref.

```js
function Search() {
  const input = useRef(null)
  return html.div({}, [
    html.input({ ref: input }),
    html.button({ onClick: () => input.current.focus() }, 'Focus search'),
  ])
}
```

## Layout effects

`useLayoutEffect(setup, dependencies)` follows the dependency and cleanup rules
of `useEffect`. It runs synchronously after DOM changes and ref assignment.
Use it to measure or adjust layout before the browser paints. Updates made by
a layout effect are applied before Vqua returns from the commit. Layout effects
are skipped during SSR and first run on the client after hydration.

## Memoization

`useMemo(calculate, dependencies)` caches a calculation result within a
component instance. `useCallback(callback, dependencies)` caches the function
itself and can keep a handler or effect dependency stable across renders.
Both compare dependencies with `Object.is`. With an empty array, the result is
reused until unmount. If the array is omitted, the value is recomputed or the
function is replaced on each render.

```js
function FilteredTasks({ tasks, query, onSelect }) {
  const visible = useMemo(
    () => tasks.filter(task => task.text.includes(query)),
    [tasks, query],
  )
  const select = useCallback(event => onSelect(event.target.value), [onSelect])
  return html.select({ onChange: select }, visible.map(task =>
    html.option({ key: task.id, value: task.id }, task.text),
  ))
}
```

## Context

Create a context once, at module scope. Render its `Provider` as a component and
pass `value` along with the children. `useContext` reads from the closest provider
of that context. The default applies outside a provider. A provider with an
explicit `undefined` supplies `undefined`.

```js
const Theme = createContext('light')

function Toolbar() {
  const theme = useContext(Theme)
  return html.div({ class: theme }, 'Toolbar')
}

function App({ theme }) {
  return html.h(Theme.Provider, { value: theme }, [html.h(Toolbar)])
}
```

Providers add no DOM nodes and work during SSR and hydration.
