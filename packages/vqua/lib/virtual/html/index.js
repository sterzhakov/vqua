const hasKey = require('../hasKey')
const { TAG_TYPE, TEXT_TYPE } = require('../../constants/nodeTypes')
const tags = require('./tags')
const B = require('berries')

const h = (tag, props = {}, childs) => {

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

