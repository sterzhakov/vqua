const { html, render } = require('../../index')
const Component = require('../virtual/Component')
const createLiveTree = require('../virtual/createTree')
const filterDomNodes = require('../virtual/filterDomNodes')
const vqua2string = require('vqua2string')

describe('Public API hydration behavior', () => {

  it('reuses matching server dom and attaches an event handler', () => {

    let handlerCalls = 0
    const root = document.createElement('div')

    root.innerHTML = '<button id="target">Click</button>'

    const serverButton = root.firstChild

    render(root, [], [
      html.button({
        id: 'target',
        onClick: () => { handlerCalls += 1 }
      }, 'Click')
    ])

    expect(root.firstChild).toBe(serverButton)

    root.firstChild.click()

    expect(handlerCalls).toBe(1)

  })

  it('updates mismatched text while preserving matching tag and text nodes', () => {

    const root = document.createElement('div')

    root.innerHTML = '<p>server</p>'

    const paragraph = root.firstChild
    const textNode = paragraph.firstChild

    render(root, [], [html.p({}, 'client')])

    expect(root.innerHTML).toBe('<p>client</p>')
    expect(root.firstChild).toBe(paragraph)
    expect(root.firstChild.firstChild).toBe(textNode)

  })

  it('replaces a mismatched tag', () => {

    const root = document.createElement('div')

    root.innerHTML = '<div>content</div>'

    const serverDiv = root.firstChild

    render(root, [], [html.p({}, 'content')])

    expect(root.innerHTML).toBe('<p>content</p>')
    expect(root.firstChild).not.toBe(serverDiv)

  })

  it('reuses matching server dom rendered by a component', () => {

    class App extends Component {

      render() {

        return html.main({},
          html.h1({}, this.props.title),
          html.p({}, 'content')
        )

      }

    }

    const root = document.createElement('div')

    root.innerHTML = '<main><h1>Title</h1><p>content</p></main>'

    const main = root.firstChild
    const heading = main.firstChild
    const paragraph = main.lastChild

    render(root, [], [App.v({ title: 'Title' })])

    expect(root.firstChild).toBe(main)
    expect(root.firstChild.firstChild).toBe(heading)
    expect(root.firstChild.lastChild).toBe(paragraph)

  })

  it('produces the same html on the server and client', () => {

    class App extends Component {

      render() {

        return html.article({ class: 'card' },
          html.h2({}, this.props.title),
          html.p({}, 'Hello ', html.strong({}, this.props.name), '!')
        )

      }

    }

    const templateNodes = [App.v({ title: 'Title', name: 'world' })]
    const serverLiveNodes = createLiveTree([], templateNodes, {
      hooks: false,
      context: {},
    })
    const serverHtml = vqua2string(filterDomNodes(serverLiveNodes))
    const root = document.createElement('div')

    render(root, [], templateNodes)

    expect(root.innerHTML).toBe(serverHtml)

  })

})
