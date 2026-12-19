const mapNodes = require('./mapNodes')
const { isObjectRef } = require('./refs')
const { TAG_TYPE } = require('../constants/nodeTypes')

module.exports = (nodes, instance) => {

    return mapNodes(nodes, node => {

      if (node && 'ref' in node && !node.isChildFromProps) {

        if (node.type === TAG_TYPE && isObjectRef(node.ref)) return node

        return Object.assign({}, node, {
          ref: {
            name: node.ref,
            instance,
          }
        })

      }

      return node

    })

}
