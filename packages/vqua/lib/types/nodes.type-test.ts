import type { DomAction, LiveNode, PatchNode, TemplateChild } from './nodes.js'
import countDomNodes = require('../virtual/countDomNodes.js')
import nodeTypes = require('../constants/nodeTypes.js')
import actionTypes = require('../constants/actionTypes.js')

const children: TemplateChild = [
  null, undefined, 'text', [
    { type: nodeTypes.TAG_TYPE, tag: 'div', props: { id: 'target' }, childs: [0] }
  ]
]

function readInstance(node: LiveNode) {
  if (node.type === nodeTypes.INSTANCE_TYPE) return node.instance
  // @ts-expect-error Only instance nodes carry component instances.
  return node.instance
}

const actions: DomAction[] = [actionTypes.CREATE_NODE, actionTypes.DELETE_NODE]
const patch: PatchNode = {
  liveNode: null, templateNode: null, actions, limit: 0, nextLimit: 1, childs: []
}

const count: number = countDomNodes([
  { type: nodeTypes.INSTANCE_TYPE, childDomNodesCount: 2 },
  { type: nodeTypes.TEXT_TYPE },
  null
])

// @ts-expect-error Counting an instance requires the cached count.
countDomNodes([{ type: nodeTypes.INSTANCE_TYPE }])
// @ts-expect-error The action list accepts only the runtime action discriminants.
actions.push(99)
