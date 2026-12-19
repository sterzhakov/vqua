const B = require('berries')

const domRefs = new WeakMap()

const isObjectRef = ref => ref && typeof ref === 'object' && Object.hasOwn(ref, 'current')

const removeDomRef = dom => {
  const ref = domRefs.get(dom)
  if (!ref) return
  if (ref.current === dom) ref.current = null
  domRefs.delete(dom)
}

const addRef = (node, payload) => {

  if (isObjectRef(node.ref)) {
    domRefs.set(payload, node.ref)
    node.ref.current = payload
    return
  }

  node.ref.instance.refs =
    Object.assign({}, node.ref.instance.refs, {
      [node.ref.name]: payload
    })

}

const removeRef = (node) => {

  if (isObjectRef(node.ref)) return

  node.ref.instance.refs =
    B.omit(node.ref.instance.refs, node.ref.name)

}

module.exports = { addRef, removeRef, isObjectRef, removeDomRef }
