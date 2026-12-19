const assert = require('node:assert/strict')
const { test } = require('node:test')
const { JSDOM } = require('jsdom')
const { html, render } = require('vqua')
const Component = require('vqua/lib/virtual/Component')
const applyStateBatch = require('./applyStateBatch')

function mount(t) {
  const { window } = new JSDOM()
  const previousDocument = global.document
  global.document = window.document
  t.after(() => {
    window.close()
    if (previousDocument === undefined) delete global.document
    else global.document = previousDocument
  })

  const root = document.createElement('main')
  const effects = []

  class Counter extends Component {
    constructor(props, context) {
      super(props, context)
      this.state = { count: 0, label: 'ready' }
    }

    beforeUpdate() { effects.push(['before', root.textContent]) }
    afterUpdate() { effects.push(['after', root.textContent]) }
    render() {
      effects.push(['render', this.state.count])
      return html.p({}, `${this.state.count} · ${this.state.label}`)
    }
  }

  const live = render(root, [], [Counter.v()])
  const instance = live[0].childs[0].instance
  const text = root.firstChild.firstChild
  const value = Object.getOwnPropertyDescriptor(window.Node.prototype, 'nodeValue')

  Object.defineProperty(text, 'nodeValue', {
    get() { return value.get.call(this) },
    set(next) {
      effects.push(['write', next])
      value.set.call(this, next)
    },
  })
  effects.length = 0

  return { root, live, instance, effects, text }
}

const increment = state => ({ count: state.count + 1 })
const updateLabel = state => ({ label: `count ${state.count}` })

const cases = {
  sequential(instance) {
    instance.setState(increment(instance.state))
    instance.setState(updateLabel(instance.state))
  },
  manual(instance) {
    const first = increment(instance.state)
    instance.setState({ ...first, ...updateLabel({ ...instance.state, ...first }) })
  },
  batch(instance) {
    applyStateBatch(instance, [increment, updateLabel])
  },
}

for (const [name, update] of Object.entries(cases)) {
  test(name, t => {
    const { root, instance, effects, text } = mount(t)
    update(instance)

    assert.deepEqual(instance.state, { count: 1, label: 'count 1' })
    assert.equal(root.textContent, '1 · count 1')
    assert.equal(root.firstChild.firstChild, text)

    const steps = name === 'sequential'
      ? [['0 · ready', '1 · ready'], ['1 · ready', '1 · count 1']]
      : [['0 · ready', '1 · count 1']]

    assert.deepEqual(effects, steps.flatMap(([before, after]) => [
      ['before', before], ['render', 1], ['write', after], ['after', after],
    ]))

    t.diagnostic(`render=${steps.length}, DOM writes=${steps.length}, hook pairs=${steps.length}`)
  })
}

test('a failed calculation leaves the original state and DOM intact', t => {
  const { root, instance, effects } = mount(t)

  assert.throws(() => applyStateBatch(instance, [increment, () => {
    throw new Error('test updater failed')
  }]), /test updater failed/)
  assert.deepEqual(instance.state, { count: 0, label: 'ready' })
  assert.equal(root.textContent, '0 · ready')
  assert.deepEqual(effects, [])
})

test('an instance removed during calculation discards the queued patch', t => {
  const { root, live, instance, effects } = mount(t)

  assert.equal(applyStateBatch(instance, [increment, () => {
    render(root, live, [])
    return { label: 'unused' }
  }]), false)
  assert.equal(instance.unmounted, true)
  assert.deepEqual(instance.state, { count: 0, label: 'ready' })
  assert.equal(root.textContent, '')
  assert.deepEqual(effects, [])
})

test('an intervening direct setState wins over the stale draft', t => {
  const { root, instance } = mount(t)

  assert.equal(applyStateBatch(instance, [increment, () => {
    instance.setState({ label: 'direct' })
    return { label: 'unused' }
  }]), false)
  assert.deepEqual(instance.state, { count: 0, label: 'direct' })
  assert.equal(root.textContent, '0 · direct')
})

test('the component may reject the complete patch through isNeedUpdate', t => {
  const { root, instance, effects } = mount(t)
  let observed
  instance.isNeedUpdate = (props, nextState) => {
    observed = nextState
    return false
  }

  assert.equal(applyStateBatch(instance, [increment, updateLabel]), false)
  assert.deepEqual(observed, { count: 1, label: 'count 1' })
  assert.deepEqual(instance.state, { count: 0, label: 'ready' })
  assert.equal(root.textContent, '0 · ready')
  assert.deepEqual(effects, [])
})
