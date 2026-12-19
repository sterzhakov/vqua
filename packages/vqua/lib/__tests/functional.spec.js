const { functional, html, render, useState, useEffect } = require('../../index')
const createLiveTree = require('../virtual/createTree')
const filterDomNodes = require('../virtual/filterDomNodes')
const vqua2string = require('vqua2string')

describe('Functional components', () => {
  it('keeps state, setters and DOM nodes with their keys during a reorder', () => {
    const setters = new Map()
    let initializations = 0
    const Row = functional(({ label }) => {
      const [count, setCount] = useState(() => { initializations++; return 0 })
      const [suffix, setSuffix] = useState('!')
      setters.set(label, [setCount, setSuffix])
      return html.button({}, label + count + suffix)
    })
    const root = document.createElement('main')
    const rows = keys => keys.map(key => Row.v({ key, label: key }))
    const live = render(root, [], rows(['a', 'b']))
    const button = root.firstChild
    const [setCount, setSuffix] = setters.get('a')
    setCount(previous => previous + 1)
    setSuffix('?')
    render(root, live, rows(['b', 'a']))
    expect(root.lastChild).toBe(button)
    expect(root.textContent).toBe('b0!a1?')
    expect(setters.get('a')[0]).toBe(setCount)
    expect(initializations).toBe(2)
  })

  it('runs effects after DOM changes and cleans up on dependency changes and tag removal', (done) => {
    const calls = []
    const root = document.createElement('main')
    let setValue
    const Counter = functional(() => {
      const [value, set] = useState(0)
      setValue = set
      useEffect(() => {
        calls.push('setup:' + root.textContent)
        return () => calls.push('cleanup:' + value)
      }, [value])
      return html.p({}, value)
    })
    const live = render(root, [], [html.div({}, Counter.v())])
    expect(calls).toEqual([])

    Promise.resolve().then(() => {
      expect(calls).toEqual(['setup:0'])
      setValue(1)
      expect(root.textContent).toBe('1')
    }).then(() => {
      expect(calls).toEqual(['setup:0', 'cleanup:0', 'setup:1'])
      setValue(1)
      render(root, live, [])
      setValue(2)
      expect(root.textContent).toBe('')
      expect(calls).toEqual(['setup:0', 'cleanup:0', 'setup:1', 'cleanup:1'])
    }).then(done, done.fail)
  })

  it('skips effects during SSR and runs them after hydration', (done) => {
    const effect = jasmine.createSpy('effect')
    const Welcome = functional(() => {
      const [message] = useState('Hello')
      useEffect(effect, [])
      return html.h1({}, message)
    })
    const template = [Welcome.v()]
    const root = document.createElement('main')
    root.innerHTML = vqua2string(filterDomNodes(createLiveTree([], template)))
    const heading = root.firstChild

    Promise.resolve().then(() => {
      expect(effect).not.toHaveBeenCalled()
      const live = render(root, [], template)
      expect(root.firstChild).toBe(heading)
      return live
    }).then(live => {
      expect(effect).toHaveBeenCalledTimes(1)
      render(root, live, template)
    }).then(() => {
      expect(effect).toHaveBeenCalledTimes(1)
    }).then(done, done.fail)
  })

  it('rejects hooks outside a component and changes to hook order', () => {
    expect(() => useState(0)).toThrowError(/while rendering/)
    const View = functional(({ extra }) => {
      if (extra) useState(0)
      return html.p({}, 'example')
    })
    const root = document.createElement('main')
    const live = render(root, [], [View.v()])
    expect(() => render(root, live, [View.v({ extra: true })])).toThrowError(/Hook order/)
  })

  it('discards effects for a component removed before its first flush', (done) => {
    const setup = jasmine.createSpy('setup')
    const View = functional(() => {
      useEffect(setup, [])
      return html.p({}, 'example')
    })
    const root = document.createElement('main')
    const live = render(root, [], [html.div({}, View.v())])
    render(root, live, [])
    Promise.resolve().then(() => {
      expect(setup).not.toHaveBeenCalled()
    }).then(done, done.fail)
  })

  it('creates a new instance when its parent tag is replaced', (done) => {
    const calls = []
    let setCount
    const View = functional(() => {
      const [count, set] = useState(0)
      setCount = set
      useEffect(() => {
        calls.push('setup')
        return () => calls.push('cleanup')
      }, [])
      return html.p({}, count)
    })
    const root = document.createElement('main')
    const live = render(root, [], [html.div({}, View.v())])

    Promise.resolve().then(() => {
      setCount(1)
      render(root, live, [html.section({}, View.v())])
      expect(root.innerHTML).toBe('<section><p>0</p></section>')
    }).then(() => {
      expect(calls).toEqual(['setup', 'cleanup', 'setup'])
    }).then(done, done.fail)
  })
})
