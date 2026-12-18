const B = require('berries')
const getComponentDomKey = require('./getComponentDomKey')
const {
  ROOT_TYPE, TEXT_TYPE, TAG_TYPE, CLASS_TYPE, INSTANCE_TYPE
} = require('../constants/nodeTypes')


const loop = (node, instance = null, useComponentDomKeys = false) => {

  if (Array.isArray(node)) {

    const newNodes = node.reduce((newNodes, _node) => {
      const newNode = loop(_node, instance, useComponentDomKeys)
      return (newNode) ? [ ...newNodes,  newNode] : newNodes
    }, [])

    return B.flatten(newNodes)

  } else

  if (node.type == TAG_TYPE) {

    return Object.assign({},
      B.omit(node, 'childs'),
      { instance },
      { childs: loop(node.childs, instance, useComponentDomKeys) },
      useComponentDomKeys ? getComponentDomKey(node) : {}
    )

  } else

  if (node.type == TEXT_TYPE) {

    return Object.assign({}, { instance }, node,
      useComponentDomKeys ? getComponentDomKey(node) : {}
    )

  } else

  if (node.type == INSTANCE_TYPE) {

    return loop(node.childs, node.instance, useComponentDomKeys)

  } else

  if (node.type == ROOT_TYPE) {

    return loop(node.childs, instance, useComponentDomKeys)

  } else {

    return null

  }

}

module.exports = loop
