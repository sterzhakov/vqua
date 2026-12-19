const hasKey = require('./hasKey')
const B = require('berries')
const humanizeNodes = require('./humanizeNodes')
const countDomNodes = require('./countDomNodes')
const createLiveTree = require('./createTree')
const filterDomNodes = require('./filterDomNodes')
const getParentNodes = require('./getParentNodes')
const filterNodesOffsets = require('./filterNodesOffsets')
const createPatchTree = require('../patch/createTree')
const findDomNode = require('../dom/findDomNode')
const updateDomTree = require('../dom/updateTree')
const eachNodes = require('./eachNodes')
const { INSTANCE_TYPE, CLASS_TYPE } = require('../constants/nodeTypes')
const hookNode = require('./hookNode')
const { flushLayoutEffects } = require('./layoutEffects')
const { AFTER_DOM_CREATE } = require('../constants/hookTypes')
const mapNodes = require('./mapNodes')
const createNodesWithRefs = require('./createNodesWithRefs')

class Base {

  static defaultProps() {

    return {}

  }

  static v(props = {}, ...childs) {

    const newProps = B.omit(props, 'ref', 'key')

    const baseParams = {
      type: CLASS_TYPE,
      class: this,
      props: newProps,
      childs,
    }

    const refParams = props.ref
      ? { ref: props.ref }
      : {}

    const keyParams = hasKey(props.key)
      ? { key: props.key }
      : {}

    return Object.assign({},
      baseParams,
      refParams,
      keyParams
    )

  }

  constructor(props, context) {

    this.node = null
    this.refs = {}

    this.props = props
    this.state = {}
    this.context = context

    this.prevProps = {}
    this.prevState = {}
    this.prevContext = {}

    this.unmounted = false

  }


  isNeedUpdate(nextProps, nextState, nextContext) {

    return true

  }

  passContext() {

    return {}

  }

  render() {

    return null

  }

  setState(newState, callback = false) {

    const newMergedState = Object.assign({}, this.state, newState)

    const parentContext = this.node.context
    const newContext = B.clone(parentContext)
    // Context providers carry their scope on an enumerable symbol.
    for (const key of Object.getOwnPropertySymbols(parentContext)) {
      newContext[key] = parentContext[key]
    }

    const injectedContext = this.constructor.injectContext
      ? B.pick(newContext, ...this.constructor.injectContext())
      : {}

    if (
      !this.isNeedUpdate(this.props, newMergedState, injectedContext)
    ) return false

    if ('beforeUpdate' in this) {

      this.beforeUpdate(this.props, newMergedState, injectedContext)

    }

    this.waitAfterUpdate = true

    this.state = newMergedState

    const liveNodes = this.node.childs

    const templateNodes = createNodesWithRefs(
      B.flatten([ this.render() ]),
      this
    )

    const newLiveNodes =
      createLiveTree(liveNodes, templateNodes, {
        hooks: true,
        linkParent: true,
        childDomNodesCount: true,
        index: true,
        context: Object.assign({}, newContext, this.passContext()),
        liveParentNode: this.node,
        liveParentInstanceNode: this.node,
      })

    this.node.childs = newLiveNodes

    this.node.childDomNodesCount = countDomNodes(newLiveNodes)

    const filteredLiveNodes = filterDomNodes(liveNodes, this, true)

    const filteredTemplateNodes = filterDomNodes(newLiveNodes, this, true)

    const parentNodes = getParentNodes(this.node)

    const parentOffsets = filterNodesOffsets(parentNodes)

    const offset = parentOffsets[parentOffsets.length - 1]

    const domRootNode = findDomNode(parentNodes[0].dom, parentOffsets.slice(0, -1))

    let parent = this.node.parent

    while (parent && parent.type == INSTANCE_TYPE) {

      parent.childDomNodesCount = countDomNodes(parent.childs)
      parent = parent.parent

    }

    const domRootChildNodes =
      Array.from(domRootNode.childNodes)
        .slice(offset, offset + filteredLiveNodes.length)

    const patchNodes =
      createPatchTree({
        offset,
        domNodes: domRootChildNodes,
        liveNodes: filteredLiveNodes,
        templateNodes: filteredTemplateNodes,
      })

    updateDomTree({ patchNodes, parentDomNode: domRootNode })

    eachNodes([this.node], (liveNode) => {

      if (liveNode.type == INSTANCE_TYPE) {

        hookNode(AFTER_DOM_CREATE, liveNode, null, null)

      }

    })

    flushLayoutEffects()


  }

}

module.exports = Base

