const path = require('node:path')

if (process.argv[2] !== '--worker') {
  const { spawnSync } = require('node:child_process')
  const result = spawnSync(process.execPath, [__filename, '--worker', ...process.argv.slice(2)], {
    env: { ...process.env, NODE_PATH: path.resolve(__dirname, '../packages') },
    stdio: 'inherit',
  })

  if (result.error) throw result.error
  process.exitCode = result.status ?? 1
} else {
  benchmark()
}

function benchmark() {
  const assert = require('node:assert/strict')
  const { performance } = require('node:perf_hooks')
  const { sortLiveNodes } = require('vqua/lib/virtual/sortNodes')
  const sizes = [100, 1000, 10000]

  function measure(name, size, prepare, options = {}) {
    const { runs = 5, batch = 1 } = options
    const warmup = prepare()
    warmup.verify(warmup.run())
    const times = Array.from({ length: runs }, () => {
      const { run } = prepare()
      const start = performance.now()
      for (let index = 0; index < batch; index++) run()
      return (performance.now() - start) / batch
    }).sort((a, b) => a - b)

    // Measure DOM mutations on a separate run so observation adds no timing overhead.
    const { root, run, verify } = prepare()
    const mutations = root ? countDomWrites(run, verify) : '-'

    console.log(`${name}\t${size}\t${times[Math.floor(runs / 2)].toFixed(3)}\t${mutations}`)
  }

  console.log(`Node ${process.version} on ${process.platform}/${process.arch}`)
  console.log('scenario\tsize\tmedian_ms\tdom_writes')

  for (const size of sizes) {
    const live = Array.from({ length: size }, (_, key) => ({ key }))
    const midpoint = size / 2
    const kept = live.slice(midpoint)
    const added = live.slice(0, midpoint).map(({ key }) => ({ key: key + size }))
    const cases = [
      ['sort/reverse', [...live].reverse(), [...live].reverse()],
      ['sort/add-delete', [...kept, ...added], [...kept, ...added.map(() => null), ...live.slice(0, midpoint)]],
    ]

    for (const [name, next, expected] of cases) {
      const templateNodes = next.map(({ key }) => ({ key }))
      measure(name, size, () => ({
        run: () => sortLiveNodes(live, { templateNodes }),
        verify(result) {
          assert.equal(result.length, expected.length)
          expected.forEach((node, index) => assert.equal(result[index], node))
        },
      }), { batch: Math.max(1, Math.floor(10000 / size)) })
    }
  }

  if (process.argv.includes('--sort-only')) return

  const cleanup = require('jsdom-global')()
  try {
    benchmarkRender(sizes, measure, assert)
  } finally {
    cleanup()
  }
}

function countDomWrites(run, verify) {
  const methods = [
    [window.Node.prototype, 'insertBefore'],
    [window.Node.prototype, 'removeChild'],
    [window.Node.prototype, 'replaceChild'],
    [window.Element.prototype, 'setAttribute'],
    [window.Element.prototype, 'removeAttribute'],
  ]
  const saved = methods.map(([prototype, name]) => [prototype, name, prototype[name]])
  const textPrototype = window.Node.prototype
  const text = Object.getOwnPropertyDescriptor(textPrototype, 'nodeValue')
  let writes = 0

  try {
    for (const [prototype, name, original] of saved) {
      prototype[name] = function (...args) {
        writes++
        return original.apply(this, args)
      }
    }

    Object.defineProperty(textPrototype, 'nodeValue', {
      ...text,
      set(value) {
        writes++
        return text.set.call(this, value)
      },
    })

    verify(run())
    return writes
  } finally {
    for (const [prototype, name, original] of saved) prototype[name] = original
    Object.defineProperty(textPrototype, 'nodeValue', text)
  }
}

function benchmarkRender(sizes, measure, assert) {
  const { html, render } = require('vqua')
  const Component = require('vqua/lib/virtual/Component')
  const createLiveTree = require('vqua/lib/virtual/createTree')
  const filterDomNodes = require('vqua/lib/virtual/filterDomNodes')
  const vqua2string = require('vqua2string')

  class Row extends Component {
    render() {
      return html.li({}, this.props.label)
    }
  }

  class List extends Component {
    render() {
      const { keys, changed } = this.props
      return html.ul({}, keys.map(key => Row.v({ key, label: key === changed ? 'updated' : String(key) })))
    }
  }

  const renderToString = template => vqua2string(filterDomNodes(createLiveTree([], template)))
  const renderSizes = process.argv.includes('--large-dom') ? sizes : sizes.slice(0, 2)

  for (const size of renderSizes) {
    const keys = Array.from({ length: size }, (_, key) => key)
    const list = (ids, changed) => [html.ul({}, ids.map(key => html.li({ key }, key === changed ? 'updated' : String(key))))]
    const initial = list(keys)
    const withOneUpdate = list(keys, keys[0])
    const reverse = list([...keys].reverse())
    const added = list([...keys, size])
    const removed = list(keys.slice(1))
    const nested = [List.v({ keys })]
    const nestedUpdate = [List.v({ keys, changed: keys[0] })]
    const serverHtml = renderToString(initial)
    const cases = [
      ['render/mount', null, initial, size, '0'],
      ['render/update-one', initial, withOneUpdate, size, 'updated'],
      ['render/reverse', initial, reverse, size, String(size - 1)],
      ['render/add-one', initial, added, size + 1, '0'],
      ['render/delete-one', initial, removed, size - 1, '1'],
      ['render/nested-update', nested, nestedUpdate, size, 'updated'],
      ['render/hydrate', serverHtml, initial, size, '0'],
    ]

    for (const [name, before, after, count, label] of cases) {
      measure(name, size, () => {
        const root = document.createElement('div')
        let live = []
        if (typeof before === 'string') root.innerHTML = before
        else if (before) live = render(root, [], before)
        const first = root.querySelector('li')

        return {
          root,
          run: () => render(root, live, after),
          verify() {
            assert.equal(root.firstChild.children.length, count)
            assert.equal(root.firstChild.firstChild.textContent, label)
            if (name === 'render/hydrate') assert.equal(root.firstChild.firstChild, first)
            if (name === 'render/reverse') assert.equal(root.firstChild.lastChild, first)
          },
        }
      }, { runs: 3 })
    }

    measure('ssr/serialize', size, () => ({
      run: () => renderToString(initial),
      verify: actual => assert.equal(actual, serverHtml),
    }), { runs: 3 })
  }
}
