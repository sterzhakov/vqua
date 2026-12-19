# Vqua

![Vqua logo](logo.jpg)

Vqua is a JavaScript UI framework with functional components, hooks and a virtual
DOM. It uses ordinary JavaScript calls to describe the UI and supports
server-side rendering, hydration and client-side routing.

Originally built in 2017–2018, this repository now includes a reproducible test
suite, two working SSR demos and benchmarks for the reconciliation pipeline.
It is a framework internals project with runnable examples.

## Run locally

From the repository root with Node.js 24, install dependencies and start Todo.

```sh
npm ci --ignore-scripts
npm run demo:todo
```

Open [Todo](http://127.0.0.1:8081/) to add, complete or delete tasks and try
navigation between Tasks and Welcome. In a separate terminal, run
`npm run demo:boilerplate` for the [minimal two-page SSR app](http://127.0.0.1:8000/).
Both commands bundle the local Vqua source and serve it on loopback.

## A component

```js
const { functional, html, render, useState } = require('vqua')

const Counter = functional(function Counter() {
  const [count, setCount] = useState(0)
  return html.button({
    onClick: () => setCount(previous => previous + 1)
  }, `Count: ${count}`)
})

render(document.getElementById('app'), [], [Counter.v()])
```

Run the [counter example](examples/counter.js) from the repository root on macOS
or Linux with `env NODE_PATH=./packages node examples/counter.js`. It mounts the
component in jsdom, clicks the button and verifies that the same DOM node now
displays `Count: 1`.

The [effect example](examples/effect.js) shows how a subscription is installed
and cleaned up. Run it with `env NODE_PATH=./packages node examples/effect.js`.
See the [hook and migration guide](docs/HOOKS.md) for the `2.0.0-beta.1` contract.

For larger examples, see the [Todo component](packages/vqua-todo-ssr/build/components/Todo.js)
and the [boilerplate routes](packages/vqua-boilerplate-ssr/build/config/routes.js).

## How it works

The renderer reconciles a template tree with a live tree that holds component
instances. It then projects the live tree into DOM-shaped nodes and computes
patch actions. In the browser, the first render can match those nodes against
existing server-rendered HTML. On the server, the same projection is serialized
to HTML. [Architecture and reconciliation diagrams](docs/ARCHITECTURE.md)

- [Core renderer](packages/vqua), [DOM import](packages/dom2vqua),
  [HTML import](packages/html2vqua), [HTML serialization](packages/vqua2string)
  and [interpolation](packages/vqua-interpolate)
- [Router](packages/vqua-router), [client navigation](packages/vqua-navigation)
  and [HTTP server](packages/vqua-server)
- [Engineering decisions](docs/decisions), [test audit](docs/TEST_AUDIT.md)
  and [batching experiment](docs/RESEARCH.md)

## Checks and measurements

```sh
npm run typecheck
npm test
npm run test:demos
npm run benchmark
```

The [CI workflow](.github/workflows/ci.yml) runs type checking, library tests and
SSR smoke tests on Node.js 24. The benchmark reports reconciliation, DOM updates,
SSR and hydration separately. In one local run, matching 10,000 reversed keys
went from 74.9 ms to 1.9 ms. A full reversal of 1,000 DOM nodes in jsdom went from
97.2 ms to 88.9 ms. [Methodology and full results](docs/PERFORMANCE.md)

## Scope and limitations

- State updates are synchronous. Effects run in a microtask after the client
  render. The explicit batching prototype lives in
  `experiments/`.
- The server builds an entire HTML response in memory. The serializer escapes
  ordinary HTML text and quoted attributes. URL, CSS, script and dynamic-name
  contexts require their own validation.
- The project has a known listener cleanup gap and a dependency cycle
  between `vqua` and `dom2vqua`. Some development dependencies are legacy.
  [Known issues and regression status](docs/EXPECTED_FAILURES.md)
- TypeScript checking covers the internal node model and an initial JS module.
  [Gradual typing plan](docs/decisions/0003-gradual-type-checking.md)
