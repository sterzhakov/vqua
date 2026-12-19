const assert = require('node:assert/strict')
const { functional, html, render, useEffect, useState } = require('vqua')

const ResizeCounter = functional(() => {
  const [count, setCount] = useState(0)

  useEffect(() => {
    const onResize = () => setCount(previous => previous + 1)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  return html.p({}, `Resizes: ${count}`)
})

async function main() {
  const cleanup = require('jsdom-global')()
  try {
    const root = document.createElement('main')
    const removed = []
    const removeEventListener = window.removeEventListener.bind(window)
    window.removeEventListener = (name, listener) => {
      removed.push(name)
      removeEventListener(name, listener)
    }

    const live = render(root, [], [ResizeCounter.v()])
    await Promise.resolve()
    window.dispatchEvent(new window.Event('resize'))
    assert.equal(root.textContent, 'Resizes: 1')
    render(root, live, [])
    assert.deepEqual(removed, ['resize'])
    console.log('Resize effect installed and cleaned up')
  } finally {
    cleanup()
  }
}

main().catch(error => {
  console.error(error)
  process.exitCode = 1
})
