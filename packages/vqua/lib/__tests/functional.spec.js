const {
  functional, html, render, useState, useEffect, useRef, useLayoutEffect,
  useMemo, useCallback, createContext, useContext,
} = require('../../index')
const createLiveTree = require('../virtual/createTree')
const filterDomNodes = require('../virtual/filterDomNodes')
const vqua2string = require('vqua2string')

describe('Functional components', () => {
  it('exports the functional public API without the internal Component class', () => {
    expect(Object.keys(require('../../index')).sort()).toEqual([
      'createContext', 'functional', 'html', 'render', 'useCallback', 'useContext', 'useEffect', 'useLayoutEffect', 'useMemo', 'useRef', 'useState',
    ])
  })

  it('keeps a mutable ref per instance and attaches it to the hydrated DOM', () => {
    let elementRef
    let valueRef
    let setVisible

    function Input({ tag }) {
      const [visible, set] = useState(true)
      setVisible = set
      elementRef = useRef(null)
      valueRef = useRef(0)
      return visible ? html.div({}, [html.h(tag, { ref: elementRef })]) : null
    }

    const root = document.createElement('main')
    const template = tag => [html.h(Input, { tag })]
    root.innerHTML = vqua2string(filterDomNodes(createLiveTree([], template('input'))))
    expect(elementRef.current).toBe(null)
    const input = root.firstChild.firstChild
    let live = render(root, [], template('input'))
    const savedRef = elementRef
    valueRef.current = 7
    expect(elementRef.current).toBe(input)

    live = render(root, live, template('textarea'))
    expect(elementRef).toBe(savedRef)
    expect(elementRef.current).toBe(root.firstChild.firstChild)
    expect(elementRef.current.tagName).toBe('TEXTAREA')
    expect(valueRef.current).toBe(7)

    setVisible(false)
    expect(savedRef.current).toBe(null)
    render(root, live, [])
  })

  it('clears an object ref when an existing tag changes or drops it', () => {
    const first = { current: null }
    const second = { current: null }
    const root = document.createElement('main')
    const live = render(root, [], [html.div({ ref: first })])
    const div = root.firstChild

    const updated = render(root, live, [html.div({ ref: second })])
    expect(first.current).toBe(null)
    expect(second.current).toBe(div)

    render(root, updated, [html.div({})])
    expect(second.current).toBe(null)
  })

  it('runs layout effects synchronously on hydrated DOM and reconciles their updates', (done) => {
    const calls = []
    function Measured({ label }) {
      const ref = useRef(null)
      const [measured, setMeasured] = useState(false)
      useLayoutEffect(() => {
        calls.push('layout:' + ref.current.textContent)
        setMeasured(true)
        return () => calls.push('cleanup:' + label)
      }, [label])
      useEffect(() => { calls.push('effect:' + measured) }, [measured])
      return html.p({ ref }, label + (measured ? ' ready' : ''))
    }

    const root = document.createElement('main')
    const template = label => [html.h(Measured, { label })]
    root.innerHTML = vqua2string(filterDomNodes(createLiveTree([], template('a'))))
    const heading = root.firstChild
    expect(calls).toEqual([])

    const live = render(root, [], template('a'))
    expect(root.firstChild).toBe(heading)
    expect(heading.textContent).toBe('a ready')
    expect(calls).toEqual(['layout:a'])

    const updated = render(root, live, template('b'))
    expect(calls).toEqual(['layout:a', 'cleanup:a', 'layout:b ready'])

    Promise.resolve().then(() => {
      expect(calls).toEqual(['layout:a', 'cleanup:a', 'layout:b ready', 'effect:true'])
      render(root, updated, [])
      expect(calls[calls.length - 1]).toBe('cleanup:b')
    }).then(done, done.fail)
  })

  it('keeps cleanup when a layout effect updates one of its own dependencies', () => {
    const calls = []
    function View() {
      const [value, setValue] = useState(0)
      useLayoutEffect(() => {
        calls.push('setup:' + value)
        if (value === 0) setValue(1)
        return () => calls.push('cleanup:' + value)
      }, [value])
      return html.p({}, value)
    }
    const root = document.createElement('main')
    const live = render(root, [], [html.h(View)])
    expect(root.textContent).toBe('1')
    render(root, live, [])
    expect(calls).toEqual(['setup:0', 'cleanup:0', 'setup:1', 'cleanup:1'])
  })

  it('memoizes values and callbacks using Object.is on the dependencies', () => {
    const calculate = jasmine.createSpy('calculate').and.callFake(value => ({ value }))
    const click = jasmine.createSpy('click')
    let value
    let callback
    function View({ dependency }) {
      value = useMemo(() => calculate(dependency), [dependency])
      callback = useCallback(() => click(dependency), [dependency])
      return html.button({ onClick: callback }, 'Click')
    }
    const root = document.createElement('main')
    const template = dependency => [html.h(View, { dependency })]
    let live = render(root, [], template(NaN))
    const firstValue = value
    const firstCallback = callback
    live = render(root, live, template(NaN))
    expect(value).toBe(firstValue)
    expect(callback).toBe(firstCallback)
    expect(calculate).toHaveBeenCalledTimes(1)
    expect(click).not.toHaveBeenCalled()

    live = render(root, live, template(0))
    const zeroCallback = callback
    render(root, live, template(-0))
    expect(Object.is(value.value, -0)).toBe(true)
    expect(callback).not.toBe(zeroCallback)
    root.firstChild.click()
    expect(click).toHaveBeenCalledTimes(1)
    expect(Object.is(click.calls.mostRecent().args[0], -0)).toBe(true)
    expect(calculate).toHaveBeenCalledTimes(3)
  })

  it('preserves the memo from the last successful render when a render throws', () => {
    const cache = jasmine.createSpy('cache').and.callFake(number => number)
    const recalculate = jasmine.createSpy('recalculate')
    function View({ number, fail }) {
      const memoized = useMemo(() => cache(number), [number])
      useMemo(recalculate)
      if (fail) throw new Error('failed render')
      return html.p({}, memoized)
    }
    const root = document.createElement('main')
    const template = (number, fail) => [html.h(View, { number, fail })]
    const live = render(root, [], template(1))
    expect(() => render(root, live, template(2, true))).toThrowError('failed render')
    render(root, live, template(1))

    expect(root.textContent).toBe('1')
    expect(cache.calls.allArgs()).toEqual([[1], [2]])
    expect(recalculate).toHaveBeenCalledTimes(3)
  })

  it('reads the closest provider across SSR, hydration and local state updates', () => {
    const Theme = createContext('default')
    const Locale = createContext('en')
    let changeTheme
    let increment

    function Label() {
      const [count, setCount] = useState(0)
      increment = () => setCount(count + 1)
      return html.p({}, [String(useContext(Theme)) + '/' + useContext(Locale) + ':' + count])
    }
    function Middle({ childs }) {
      const [suffix, setSuffix] = useState('')
      changeTheme = setSuffix
      return html.h(Theme.Provider, { value: 'outer' + suffix }, [
        html.h(Label),
        ...childs,
        html.h(Theme.Provider, { value: undefined }, [html.h(Label)]),
      ])
    }
    const template = [
      html.h(Label),
      html.h(Locale.Provider, { value: 'ru' }, [
        html.h(Middle, {}, [
          html.h(Theme.Provider, { value: 'inner' }, [html.h(Label)]),
        ]),
      ]),
    ]
    const root = document.createElement('main')
    root.innerHTML = vqua2string(filterDomNodes(createLiveTree([], template)))
    expect(root.textContent).toBe('default/en:0outer/ru:0inner/ru:0undefined/ru:0')

    const first = root.firstChild
    render(root, [], template)
    expect(root.firstChild).toBe(first)
    increment()
    changeTheme('!')

    expect(root.textContent).toBe('default/en:0outer!/ru:0inner/ru:0undefined/ru:1')
  })

  it('passes context values by identity through local state renders and isolates roots', () => {
    const fallback = {}
    const supplied = { message: 'provided' }
    const Context = createContext(fallback)
    let setCount
    const observed = []

    function Reader() {
      const value = useContext(Context)
      observed.push(value)
      return html.p({}, value.message)
    }
    function Parent() {
      const [count, set] = useState(0)
      setCount = set
      return html.div({}, [html.h(Reader), String(count)])
    }
    const root = document.createElement('main')
    const secondRoot = document.createElement('main')
    render(root, [], [html.h(Context.Provider, { value: supplied }, [html.h(Parent)])])
    render(secondRoot, [], [html.h(Reader)])
    setCount(1)
    expect(observed.length).toBe(3)
    expect(observed[0]).toBe(supplied)
    expect(observed[1]).toBe(fallback)
    expect(observed[2]).toBe(supplied)
    expect(root.textContent).toBe('provided1')
    expect(secondRoot.textContent).toBe('')
    expect(() => useContext(Context)).toThrowError(/while rendering/)
  })

  it('passes props and children to an unwrapped component function', () => {
    function Panel({ title, childs }) {
      return html.section({}, html.h2({}, title), childs)
    }

    const root = document.createElement('main')
    render(root, [], [html.h(Panel, { title: 'Title' }, [html.p({}, 'Content')])])
    expect(root.innerHTML).toBe('<section><h2>Title</h2><p>Content</p></section>')
  })

  it('keeps state, setters and DOM nodes with their keys during a reorder', () => {
    const setters = new Map()
    let initializations = 0
    function Row({ label }) {
      const [count, setCount] = useState(() => { initializations++; return 0 })
      const [suffix, setSuffix] = useState('!')
      setters.set(label, [setCount, setSuffix])
      return html.button({}, label + count + suffix)
    }
    const root = document.createElement('main')
    const rows = keys => keys.map(key => html.h(Row, { key, label: key }))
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
    function Welcome() {
      const [message] = useState('Hello')
      useEffect(effect, [])
      return html.h1({}, message)
    }
    const template = [html.h(Welcome)]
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

  it('commits updates from an effect before flushing the next effect', (done) => {
    const calls = []
    const root = document.createElement('main')
    const View = functional(() => {
      const [count, setCount] = useState(0)
      useEffect(() => {
        calls.push('setup:' + root.textContent)
        if (count === 0) setCount(1)
        return () => calls.push('cleanup:' + count)
      }, [count])
      return html.p({}, count)
    })
    const live = render(root, [], [View.v()])

    Promise.resolve().then(() => {
      expect(root.textContent).toBe('1')
    }).then(() => {
      expect(calls).toEqual(['setup:0', 'cleanup:0', 'setup:1'])
      render(root, live, [])
      expect(calls).toEqual(['setup:0', 'cleanup:0', 'setup:1', 'cleanup:1'])
    }).then(done, done.fail)
  })

  it('keeps state updates synchronous and flushes the latest effect once', (done) => {
    const effect = jasmine.createSpy('effect')
    const root = document.createElement('main')
    let update
    const View = functional(() => {
      const [count, setCount] = useState(0)
      update = () => setCount(previous => previous + 1)
      useEffect(() => { effect(count) }, [count])
      return html.p({}, count)
    })
    render(root, [], [View.v()])
    update()
    expect(root.textContent).toBe('1')
    update()
    expect(root.textContent).toBe('2')

    Promise.resolve().then(() => {
      expect(effect.calls.allArgs()).toEqual([[2]])
    }).then(done, done.fail)
  })
})
