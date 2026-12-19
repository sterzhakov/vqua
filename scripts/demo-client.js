const { html, render } = require('vqua')
const Navigation = require('vqua-navigation')

module.exports = (routes, containers) => {
  const app = document.getElementById('app')
  const cache = document.getElementById('app-cache')
  const navigation = new Navigation(routes)
  let liveNodes = []

  navigation.onNavigate(({ componentName, params = {} }) => {
    const Component = containers[componentName]
    liveNodes = render(app, liveNodes, [html.h(Component, params.props)], params.context)
  })

  const navigate = (url, data) => Promise.resolve(navigation.navigate(url, data))
    .catch(error => console.error(error))

  navigate(window.location.pathname, cache.textContent)
  cache.remove()

  document.addEventListener('click', event => {
    const link = event.target.closest('a[data-demo-route]')

    if (!link || event.defaultPrevented || event.button !== 0 ||
      event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return

    event.preventDefault()

    if (link.pathname === window.location.pathname) return

    window.history.pushState(null, '', link.pathname)
    navigate(link.pathname)
  })

  window.addEventListener('popstate', () => navigate(window.location.pathname))
}
