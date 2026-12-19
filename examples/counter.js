const assert = require('node:assert/strict')
const { html, render, useState } = require('vqua')

function Counter() {
  const [count, setCount] = useState(0)
  return html.button({
    onClick: () => setCount(previous => previous + 1)
  }, `Count: ${count}`)
}

const cleanup = require('jsdom-global')('<!doctype html><main id="app"></main>')

try {
  const root = document.getElementById('app')
  render(root, [], [html.h(Counter)])

  const button = root.querySelector('button')
  assert.equal(button.textContent, 'Count: 0')

  button.click()
  assert.equal(root.querySelector('button'), button)
  assert.equal(button.textContent, 'Count: 1')
  console.log(button.textContent)
} finally {
  cleanup()
}
