const assert = require('node:assert/strict')
const { Component, html, render } = require('vqua')

class Counter extends Component {
  constructor(props, context) {
    super(props, context)
    this.state = { count: 0 }
  }

  render() {
    return html.button({
      onClick: () => this.setState({ count: this.state.count + 1 })
    }, `Count: ${this.state.count}`)
  }
}

const cleanup = require('jsdom-global')('<!doctype html><main id="app"></main>')

try {
  const root = document.getElementById('app')
  render(root, [], [Counter.v()])

  const button = root.querySelector('button')
  assert.equal(button.textContent, 'Count: 0')

  button.click()
  assert.equal(root.querySelector('button'), button)
  assert.equal(button.textContent, 'Count: 1')
  console.log(button.textContent)
} finally {
  cleanup()
}
