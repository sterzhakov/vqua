const assert = require('node:assert/strict')
const { once } = require('node:events')
const { setImmediate } = require('node:timers/promises')
const test = require('node:test')
const { JSDOM } = require('jsdom')
const createDemo = require('./demo')

async function openDemo(t, name, pages) {
  const server = await createDemo(name)
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => new Promise(resolve => server.close(resolve)))

  const origin = `http://127.0.0.1:${server.address().port}`
  const read = async url => {
    const response = await fetch(origin + url)
    assert.equal(response.status, 200, url)
    return response.text()
  }

  const dom = new JSDOM(await read('/'), { url: origin, runScripts: 'outside-only' })
  t.after(() => dom.window.close())
  const { document } = dom.window
  const heading = document.querySelector('#app h1')
  assert.equal(heading.textContent, pages.home)
  assert.ok(document.getElementById('app-cache'))
  const secondPage = new JSDOM(await read(pages.path))
  try {
    assert.equal(secondPage.window.document.querySelector('#app h1').textContent, pages.second)
  } finally {
    secondPage.window.close()
  }

  assert.ok((await read('/index.css')).includes('DodgerBlue'))
  const errors = []
  dom.window.console.error = error => errors.push(error)
  t.after(() => assert.deepEqual(errors, []))
  dom.window.eval(await read('/index.js'))
  await setImmediate()
  assert.equal(document.querySelector('#app h1'), heading)
  assert.equal(document.getElementById('app-cache'), null)

  return dom.window
}

async function checkNavigation(window, pages) {
  const { document } = window
  document.querySelector(`nav a[href="${pages.path}"]`).click()
  await setImmediate()
  assert.equal(window.location.pathname, pages.path)
  assert.equal(document.querySelector('#app h1').textContent, pages.second)

  const back = new Promise(resolve => window.addEventListener('popstate', resolve, { once: true }))
  window.history.back()
  await back
  await setImmediate()
  assert.equal(window.location.pathname, '/')
  assert.equal(document.querySelector('#app h1').textContent, pages.home)
}

test('Todo SSR hydrates, handles tasks and navigates', { timeout: 10000 }, async t => {
  const pages = { home: 'Todo app', path: '/welcome', second: 'Welcome!' }
  const window = await openDemo(t, 'todo', pages)
  const { document } = window
  const input = document.querySelector('#app input')
  input.value = 'Smoke task'
  document.querySelector('#app button').click()
  assert.equal(input.value, '')

  const task = Array.from(document.querySelectorAll('#app a'))
    .find(link => link.textContent === 'Smoke task')
  assert.ok(task)
  task.click()
  assert.equal(task.querySelector('s').textContent, 'Smoke task')
  task.nextElementSibling.click()
  assert.equal(document.querySelector('#app').textContent.includes('Smoke task'), false)

  await checkNavigation(window, pages)
})

test('boilerplate SSR hydrates and navigates', { timeout: 10000 }, async t => {
  const pages = { home: 'Welcome!', path: '/about', second: 'About the demo' }
  const window = await openDemo(t, 'boilerplate', pages)
  await checkNavigation(window, pages)
})
