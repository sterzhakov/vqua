const { html, render } = require('../../index')
const Component = require('../virtual/Component')

describe('Public API lifecycle and resources', () => {

  it('calls nested lifecycle methods in the current order', () => {

    const calls = []

    class Child extends Component {

      beforeMount() { calls.push('child beforeMount') }
      afterMount() { calls.push('child afterMount') }
      beforeUpdate() { calls.push('child beforeUpdate') }
      afterUpdate() { calls.push('child afterUpdate') }
      beforeUnmount() { calls.push('child beforeUnmount') }

      render() {

        return html.span({}, this.props.value)

      }

    }

    class Parent extends Component {

      beforeMount() { calls.push('parent beforeMount') }
      afterMount() { calls.push('parent afterMount') }
      beforeUpdate() { calls.push('parent beforeUpdate') }
      afterUpdate() { calls.push('parent afterUpdate') }
      beforeUnmount() { calls.push('parent beforeUnmount') }

      render() {

        return html.div({}, Child.v({ value: this.props.value }))

      }

    }

    const root = document.createElement('div')
    const liveNodes = render(root, [], [Parent.v({ value: 'first' })])

    expect(calls).toEqual([
      'parent beforeMount',
      'child beforeMount',
      'parent afterMount',
      'child afterMount',
    ])

    calls.length = 0

    const updatedLiveNodes = render(
      root,
      liveNodes,
      [Parent.v({ value: 'second' })]
    )

    expect(calls).toEqual([
      'parent beforeUpdate',
      'child beforeUpdate',
      'parent afterUpdate',
      'child afterUpdate',
    ])

    calls.length = 0

    render(root, updatedLiveNodes, [])

    expect(calls).toEqual([
      'parent beforeUnmount',
      'child beforeUnmount',
    ])

  })

  it('replaces an event handler without calling the previous handler', () => {

    let firstHandlerCalls = 0
    let secondHandlerCalls = 0

    class Button extends Component {

      constructor(props, context) {

        super(props, context)
        this.state = { useSecondHandler: false }

      }

      render() {

        const handleClick = this.state.useSecondHandler
          ? () => { secondHandlerCalls += 1 }
          : () => { firstHandlerCalls += 1 }

        return html.button({ onClick: handleClick }, 'Click')

      }

    }

    const root = document.createElement('div')
    const liveNodes = render(root, [], [Button.v()])
    const instance = liveNodes[0].childs[0].instance
    const button = root.firstChild

    instance.setState({ useSecondHandler: true })
    button.click()

    expect(root.firstChild).toBe(button)
    expect(firstHandlerCalls).toBe(0)
    expect(secondHandlerCalls).toBe(1)

  })

  it('removes a dom ref when its node is unmounted', () => {

    class Toggle extends Component {

      constructor(props, context) {

        super(props, context)
        this.state = { visible: true }

      }

      render() {

        return this.state.visible
          ? html.button({ ref: 'button' }, 'Click')
          : null

      }

    }

    const root = document.createElement('div')
    const liveNodes = render(root, [], [Toggle.v()])
    const instance = liveNodes[0].childs[0].instance

    expect(instance.refs.button).toBe(root.firstChild)

    instance.setState({ visible: false })

    expect(instance.refs.button).toBeUndefined()
    expect(root.childNodes.length).toBe(0)

  })

  it('removes Vqua handlers throughout deleted and replaced DOM subtrees', () => {

    let vquaClicks = 0
    let externalClicks = 0
    const onClick = () => { vquaClicks += 1 }

    function Toggle({ tag }) {
      return tag ? html.h(tag, { onClick }, [html.button({ onClick }, 'Click')]) : null
    }

    const root = document.createElement('div')
    let liveNodes = render(root, [], [html.h(Toggle, { tag: 'section' })])
    const deleted = root.firstChild
    const button = deleted.firstChild

    button.addEventListener('click', () => { externalClicks += 1 })
    button.click()
    expect(vquaClicks).toBe(2)

    liveNodes = render(root, liveNodes, [html.h(Toggle, { tag: null })])
    button.click()
    expect(vquaClicks).toBe(2)
    expect(externalClicks).toBe(2)

    liveNodes = render(root, liveNodes, [html.h(Toggle, { tag: 'section' })])
    const replaced = root.firstChild
    render(root, liveNodes, [html.h(Toggle, { tag: 'article' })])
    replaced.firstChild.click()
    expect(vquaClicks).toBe(2)

    root.firstChild.firstChild.click()
    expect(vquaClicks).toBe(4)

  })

})
