const hasKey = require('../hasKey')
module.exports = ({ templateNode }) => {

  const keyParams = hasKey(templateNode.key)
    ? { key: templateNode.key }
    : {}

  const refParams = templateNode.ref
    ? { ref: templateNode.ref }
    : {}

  const newTagNode = {
    type: templateNode.type,
    tag: templateNode.tag,
    props: templateNode.props,
    childs: templateNode.childs,
  }

  const propsParams = hasKey(templateNode.key)
    ? {
        props: Object.assign({}, templateNode.props, {
          'data-vqua-key': templateNode.key
        })
      }
    : {}

  return Object.assign({},
    newTagNode,
    refParams,
    keyParams,
    propsParams,
  )

}

