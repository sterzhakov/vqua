const hasKey = require('../hasKey')
const { TAG_TYPE, TEXT_TYPE } = require('../../constants/nodeTypes')
const tags = require('./tags')
const B = require('berries')
const { functional } = require('../functional')

const adapters = new WeakMap()

const h = (tag, props = {}, childs) => {

  if (typeof tag === 'function') {

    if (typeof tag.v === 'function') return tag.v(props, ...(childs || []))

    let adapter = adapters.get(tag)
    if (!adapter) {
      adapter = functional(tag)
      adapters.set(tag, adapter)
    }

    return adapter.v(props, ...(childs || []))

  }

  const refParams = props.ref
    ? { ref: props.ref }
    : {}

  const keyParams = hasKey(props.key)
    ? { key: props.key }
    : {}

  const newProps = B.omit(props, 'ref', 'key')

  const baseParams = {
    tag,
    type: TAG_TYPE,
    props: newProps,
    childs
  }

  return Object.assign({}, baseParams, refParams, keyParams)


}

module.exports.h = h

tags.forEach((tag) => {

  module.exports[tag] = (props = {}, ...childs) => {

    return h(tag, props, childs)

  }

})

