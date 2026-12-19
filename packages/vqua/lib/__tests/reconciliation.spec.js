const { html, render } = require('../../index')
const Component = require('../virtual/Component')

describe('Public API reconciliation', () => {

  const keyedList = (keys) => {

    return html.ul({},
      keys.map(key => html.li({ key }, key))
    )

  }

  it('adds and removes keyed elements while preserving existing dom nodes', () => {

    const root = document.createElement('div')
    const liveNodes = render(root, [], [keyedList(['a', 'b'])])
    const firstA = root.firstChild.childNodes[0]
    const firstB = root.firstChild.childNodes[1]

    const addedLiveNodes = render(
      root,
      liveNodes,
      [keyedList(['a', 'b', 'c'])]
    )

    expect(root.firstChild.textContent).toBe('abc')
    expect(root.firstChild.childNodes[0]).toBe(firstA)
    expect(root.firstChild.childNodes[1]).toBe(firstB)

    render(root, addedLiveNodes, [keyedList(['b', 'c'])])

    expect(root.firstChild.textContent).toBe('bc')
    expect(root.firstChild.childNodes[0]).toBe(firstB)

  })

  it('reorders keyed elements without recreating dom nodes', () => {

    const root = document.createElement('div')
    const liveNodes = render(root, [], [keyedList(['a', 'b', 'c'])])
    const list = root.firstChild
    const domNodes = {
      a: list.childNodes[0],
      b: list.childNodes[1],
      c: list.childNodes[2],
    }

    render(root, liveNodes, [keyedList(['c', 'a', 'b'])])

    expect(root.firstChild).toBe(list)
    expect(list.textContent).toBe('cab')
    expect(list.childNodes[0]).toBe(domNodes.c)
    expect(list.childNodes[1]).toBe(domNodes.a)
    expect(list.childNodes[2]).toBe(domNodes.b)

  })

  it('preserves keyed component instances and their state during reorder', () => {

    class Row extends Component {

      constructor(props, context) {

        super(props, context)
        this.state = { value: 0 }

      }

      render() {

        return html.li({}, `${this.props.id}:${this.state.value}`)

      }

    }

    const rows = ids => html.ul({},
      ids.map(id => Row.v({ key: id, id }))
    )

    const root = document.createElement('div')
    const liveNodes = render(root, [], [rows(['a', 'b', 'c'])])
    const rowNodes = liveNodes[0].childs[0].childs
    const rowB = rowNodes[1].instance
    const rowBDomNode = root.firstChild.childNodes[1]
    rowB.setState({ value: 7 })

    const reorderedLiveNodes = render(
      root,
      liveNodes,
      [rows(['c', 'a', 'b'])]
    )

    const reorderedRows = reorderedLiveNodes[0].childs[0].childs

    expect(root.firstChild.textContent).toBe('c:0a:0b:7')
    expect(reorderedRows[2].instance).toBe(rowB)

    rowB.setState({ value: 8 })

    expect(root.firstChild.textContent).toBe('c:0a:0b:8')
    expect(root.firstChild.childNodes[2]).toBe(rowBDomNode)

  })

  it('replaces a component class and unmounts the previous instance', () => {

    const calls = []

    class First extends Component {

      beforeUnmount() { calls.push('first beforeUnmount') }

      render() {

        return html.div({}, 'first')

      }

    }

    class Second extends Component {

      beforeMount() { calls.push('second beforeMount') }
      afterMount() { calls.push('second afterMount') }

      render() {

        return html.section({}, 'second')

      }

    }

    const root = document.createElement('div')
    const liveNodes = render(root, [], [First.v()])
    const firstInstance = liveNodes[0].childs[0].instance

    calls.length = 0

    const nextLiveNodes = render(root, liveNodes, [Second.v()])

    expect(root.innerHTML).toBe('<section>second</section>')
    expect(nextLiveNodes[0].childs[0].instance instanceof Second).toBe(true)
    expect(nextLiveNodes[0].childs[0].instance).not.toBe(firstInstance)
    expect(calls).toEqual([
      'first beforeUnmount',
      'second beforeMount',
      'second afterMount',
    ])

  })

  it('keeps instance and dom unchanged when isNeedUpdate returns false', () => {

    class StaticLabel extends Component {

      isNeedUpdate() {

        return false

      }

      render() {

        return html.span({}, this.props.label)

      }

    }

    const root = document.createElement('div')
    const liveNodes = render(
      root,
      [],
      [StaticLabel.v({ label: 'first' })]
    )
    const instance = liveNodes[0].childs[0].instance
    const span = root.firstChild

    const nextLiveNodes = render(
      root,
      liveNodes,
      [StaticLabel.v({ label: 'second' })]
    )

    expect(root.textContent).toBe('first')
    expect(root.firstChild).toBe(span)
    expect(nextLiveNodes[0].childs[0].instance).toBe(instance)
    expect(instance.props.label).toBe('first')

  })

  it('preserves multiple dom roots of a keyed component during reorder', () => {

    class Row extends Component {

      render() {

        return [html.li({}, this.props.id), html.li({}, this.props.id.toUpperCase())]

      }

    }

    const rows = ids => html.ul({},
      ids.map(id => Row.v({ key: id, id }))
    )

    const root = document.createElement('div')
    const liveNodes = render(root, [], [rows(['a', 'b', 'c'])])
    const rowBDomNodes = Array.from(root.firstChild.childNodes).slice(2, 4)

    render(root, liveNodes, [rows(['c', 'a', 'b'])])

    expect(root.firstChild.textContent).toBe('cCaAbB')
    expect(root.firstChild.childNodes[4]).toBe(rowBDomNodes[0])
    expect(root.firstChild.childNodes[5]).toBe(rowBDomNodes[1])

  })

  it('treats zero as a valid component and element key', () => {

    class Row extends Component {

      render() {

        return html.li({}, this.props.id)

      }

    }

    expect(Row.v({ key: 0, id: 'component' }).key).toBe(0)
    expect(html.li({ key: 0 }, 'element').key).toBe(0)

    const root = document.createElement('div')
    const liveNodes = render(root, [], [keyedList([0, 1])])
    const zero = root.firstChild.firstChild

    render(root, liveNodes, [keyedList([1, 0])])

    expect(root.firstChild.lastChild).toBe(zero)
    expect(zero.getAttribute('data-vqua-key')).toBe('0')

  })

})
