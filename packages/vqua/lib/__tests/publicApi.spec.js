const { html, render } = require('../../index')
const Component = require('../virtual/Component')

describe('Public API render pipeline', () => {

  it('renders a component through the package entry point', () => {

    class Greeting extends Component {

      render() {

        return html.p({ class: 'greeting' },
          'Hello ',
          html.span({}, this.props.name)
        )

      }

    }

    const root = document.createElement('div')

    render(root, [], [Greeting.v({ name: 'world' })])

    expect(root.innerHTML).toBe(
      '<p class="greeting">Hello <span>world</span></p>'
    )

  })

  it('updates props while preserving component and dom identity', () => {

    class Greeting extends Component {

      render() {

        return html.p({}, this.props.name)

      }

    }

    const root = document.createElement('div')

    const liveNodes = render(root, [], [Greeting.v({ name: 'guest' })])
    const instance = liveNodes[0].childs[0].instance
    const paragraph = root.firstChild

    const nextLiveNodes = render(
      root,
      liveNodes,
      [Greeting.v({ name: 'user' })]
    )

    expect(root.textContent).toBe('user')
    expect(nextLiveNodes[0].childs[0].instance).toBe(instance)
    expect(root.firstChild).toBe(paragraph)

  })

  it('applies sequential state updates synchronously', () => {

    class Counter extends Component {

      constructor(props, context) {

        super(props, context)
        this.state = { count: 0, label: 'Count' }

      }

      render() {

        return html.p({}, `${this.state.label}: ${this.state.count}`)

      }

    }

    const root = document.createElement('div')
    const liveNodes = render(root, [], [Counter.v()])
    const instance = liveNodes[0].childs[0].instance
    const paragraph = root.firstChild

    instance.setState({ count: 1 })
    instance.setState({ count: 2 })
    instance.setState({ label: 'Total' })

    expect(instance.state).toEqual({ count: 2, label: 'Total' })
    expect(root.textContent).toBe('Total: 2')
    expect(root.firstChild).toBe(paragraph)

  })

  it('flattens nested arrays and ignores null and undefined children', () => {

    const root = document.createElement('div')

    render(root, [], [
      html.div({},
        ['a', [html.span({}, 'b'), null]],
        undefined,
        [['c']]
      )
    ])

    expect(root.innerHTML).toBe('<div>a<span>b</span>c</div>')

  })

  it('renders components that return null or undefined', () => {

    class NullComponent extends Component {

      render() {

        return null

      }

    }

    class UndefinedComponent extends Component {

      render() {}

    }

    const root = document.createElement('div')

    render(root, [], [NullComponent.v(), UndefinedComponent.v()])

    expect(root.childNodes.length).toBe(0)

  })

  it('transitions the root tree from empty to non-empty and back', () => {

    const root = document.createElement('div')

    const emptyLiveNodes = render(root, [], [])

    expect(root.childNodes.length).toBe(0)

    const filledLiveNodes = render(
      root,
      emptyLiveNodes,
      [html.div({ id: 'content' }, 'content')]
    )

    expect(root.innerHTML).toBe('<div id="content">content</div>')

    render(root, filledLiveNodes, [])

    expect(root.childNodes.length).toBe(0)

  })

  it('transitions component output from non-empty to empty', () => {

    class Toggle extends Component {

      constructor(props, context) {

        super(props, context)
        this.state = { visible: true }

      }

      render() {

        return this.state.visible
          ? html.div({ id: 'content' }, 'content')
          : null

      }

    }

    const root = document.createElement('div')
    const liveNodes = render(root, [], [Toggle.v()])
    const instance = liveNodes[0].childs[0].instance

    expect(root.innerHTML).toBe('<div id="content">content</div>')

    instance.setState({ visible: false })

    expect(root.childNodes.length).toBe(0)

  })

  it('transitions component output from empty to non-empty and back between siblings', () => {

    class Toggle extends Component {

      constructor(props, context) {

        super(props, context)
        this.state = { visible: false }

      }

      render() {

        return this.state.visible
          ? html.div({ id: 'content' }, 'content')
          : null

      }

    }

    const root = document.createElement('div')
    const liveNodes = render(root, [], [
      html.span({}, 'before'),
      Toggle.v(),
      html.span({}, 'after')
    ])
    const instance = liveNodes[0].childs[1].instance
    const before = root.firstChild
    const after = root.lastChild

    expect(root.textContent).toBe('beforeafter')

    instance.setState({ visible: true })

    expect(root.childNodes[1].outerHTML).toBe('<div id="content">content</div>')

    instance.setState({ visible: false })

    expect(root.childNodes.length).toBe(2)
    expect(root.firstChild).toBe(before)
    expect(root.lastChild).toBe(after)

  })

})
