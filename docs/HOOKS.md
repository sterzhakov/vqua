# Functional components in Vqua 2.0 beta

`functional(view)` wraps a function in a reusable component constructor.
Call it once when declaring the component. Use `View.v(props, ...children)` to
build a template node. The wrapper receives props, including existing Vqua
`props.childs`, and returns ordinary Vqua templates.

## Migrating a class component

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
synchronous state updates and this effect queue. Existing class components and
the CommonJS entry point remain supported. Automatic state batching, React
interoperability, and public TypeScript declarations are outside this beta.

## Examples

- [Counter](../examples/counter.js) uses a state hook and a functional updater.
- [Resize subscription](../examples/effect.js) uses an effect with cleanup.
- [Todo SSR](../packages/vqua-todo-ssr/build/components/Todo.js) and
  [SSR boilerplate](../packages/vqua-boilerplate-ssr/build/containers/WelcomeContainer.js)
  render functional components on the server and client.

The beta tag identifies the local-source release. Repository commands resolve
the packages directly. Historical standalone builds and npm publishing are
separate from this preview.
