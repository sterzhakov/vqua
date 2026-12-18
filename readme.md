# Vqua packages

![Image of Yaktocat](https://raw.githubusercontent.com/sterjakovigor/vqua/master/logo.jpg)

It is a [monorepo](https://github.com/lerna/lerna) that includes packages:

*Main:*
- [vqua](https://github.com/sterjakovigor/vqua/tree/master/packages/vqua) - virtual dom

*Server prerender:*
- [vqua-router](https://github.com/sterjakovigor/vqua/tree/master/packages/vqua-router) - universal router
- [vqua-navigation](https://github.com/sterjakovigor/vqua/tree/master/packages/vqua-navigation) - browser navigation
- [vqua-server](https://github.com/sterjakovigor/vqua/tree/master/packages/vqua-server) - server prerender
- [vqua-boilerplate-ssr](https://github.com/sterjakovigor/vqua/tree/master/packages/vqua-boilerplate-ssr) - universal boilerplate
- [vqua-todo-ssr](https://github.com/sterjakovigor/vqua/tree/master/packages/vqua-todo-ssr) - vqua todo example

*Other:*
- [dom2vqua](https://github.com/sterjakovigor/vqua/tree/master/packages/dom2vqua) - transfrom dom nodes to vqua nodes
- [html2vqua](https://github.com/sterjakovigor/vqua/tree/master/packages/html2vqua) - transfrom html string to vqua nodes
- [vqua2string](https://github.com/sterjakovigor/vqua/tree/master/packages/vqua2string) - tranform vqua nodes to string
- [vqua-interpolate](https://github.com/sterjakovigor/vqua/tree/master/packages/vqua-interpolate) - transform variables in text nodes

## Run the SSR demos

From the repository root with Node.js 24:

```sh
npm ci --ignore-scripts
npm run demo:todo
npm run demo:boilerplate
```

Run each demo in its own terminal. Open [Todo](http://127.0.0.1:8081/)
or [boilerplate](http://127.0.0.1:8000/). Each command bundles the local
Vqua sources and serves the demo on loopback.

Run `npm run test:demos` to check SSR, hydration, and navigation over HTTP.
