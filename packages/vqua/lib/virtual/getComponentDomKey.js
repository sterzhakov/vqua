const hasKey = require('./hasKey')
const { INSTANCE_TYPE } = require('../constants/nodeTypes')

const keysByInstance = new WeakMap()

module.exports = (node) => {

  if (hasKey(node.key)) return {}

  const indexes = []
  let child = node

  while (child.parent && child.parent.type === INSTANCE_TYPE) {

    indexes.unshift(child.index)
    child = child.parent

    if (hasKey(child.key)) {

      // The DOM projection drops component boundaries. Keep each root
      // position tied to the surviving instance during DOM reconciliation.
      if (!keysByInstance.has(child.instance)) {
        keysByInstance.set(child.instance, new Map())
      }

      const keys = keysByInstance.get(child.instance)
      const position = indexes.join('.')

      if (!keys.has(position)) keys.set(position, Symbol())

      return { key: keys.get(position) }

    }

  }

  return {}

}
