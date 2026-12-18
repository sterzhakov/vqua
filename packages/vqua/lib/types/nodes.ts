import type * as NodeTypes from '../constants/nodeTypes.js'
import type * as ActionTypes from '../constants/actionTypes.js'

type RootType = typeof NodeTypes.ROOT_TYPE
type TextType = typeof NodeTypes.TEXT_TYPE
type TagType = typeof NodeTypes.TAG_TYPE
type ClassType = typeof NodeTypes.CLASS_TYPE
type InstanceType = typeof NodeTypes.INSTANCE_TYPE

export type Key = string | number | symbol
export type DomProps = Record<string, unknown>
export type Props = Record<string, unknown>
export type State = Record<string, unknown>
export type Context = Record<string, unknown>
export type Refs = Partial<Record<string, Node | StoredInstance>>
export type DomAction = (typeof ActionTypes)[keyof typeof ActionTypes]

export interface ComponentInstance<
  P extends object = Props,
  S extends object = State,
  C extends object = Context,
> {
  node: LiveInstanceNode | null
  props: P & { childs?: TemplateChild[] }
  state: S
  context: C
  refs: Refs
  unmounted: boolean
  render(): TemplateChild
  setState(state: Partial<S>): false | void
}

interface RefBinding {
  name: string
  instance: StoredInstance
}

// A heterogeneous tree stores instances with different props, state and context.
type StoredInstance = ComponentInstance<object, object, object>

interface NodeOptions<R> {
  key?: Key
  ref?: R
}

type TextValue = string | number | boolean | bigint | symbol

interface TextNode {
  type: TextType
  text: TextValue
}

interface TemplateTextNode extends TextNode {
  childs: []
}

interface TemplateTagNode extends NodeOptions<string> {
  type: TagType
  tag: string
  props: DomProps
  childs: TemplateChild[]
}

interface TemplateClassNode extends NodeOptions<string> {
  type: ClassType
  class: (new (...args: never[]) => StoredInstance) & { defaultProps(): object }
  props: Props
  childs: TemplateChild[]
}

interface TemplateRootNode {
  type: RootType
  dom: ParentNode
  childs: TemplateChild[]
}

export type TemplateNode = TemplateRootNode | TemplateTagNode | TemplateTextNode | TemplateClassNode
export type TemplateChild = Exclude<TemplateNode, TemplateRootNode> |
  TextValue | null | undefined | TemplateChild[]

interface LivePosition {
  parent: LiveNode | null
  index: number
}

interface LiveBranch extends LivePosition {
  childDomNodesCount: number
  childs: LiveNode[]
}

interface LiveRootNode extends LiveBranch {
  type: RootType
  dom: ParentNode
}

interface LiveTextNode extends TextNode, LivePosition {}

interface LiveTagNode extends LiveBranch, NodeOptions<RefBinding> {
  type: TagType
  tag: string
  props: DomProps
}

export interface LiveInstanceNode extends LiveBranch, NodeOptions<RefBinding> {
  type: InstanceType
  instance: StoredInstance
  context: Context
}

export type LiveNode = LiveRootNode | LiveTextNode | LiveTagNode | LiveInstanceNode

// Patch generation receives a DOM-only projection. SSR uses the same projection.
export type DomTreeNode =
  | (TextNode & { key?: Key; instance?: StoredInstance | null; childs?: [] })
  | (Omit<LiveTagNode, keyof LiveBranch> & {
      childs: DomTreeNode[]
      instance?: StoredInstance | null
    })

export type PatchSide = DomTreeNode & { dom?: Node; order?: number | null }

export interface PatchNode {
  liveNode: PatchSide | null
  templateNode: PatchSide | null
  limit: number
  nextLimit: number
  actions: DomAction[]
  childs: PatchNode[]
}

export type DomCountInput =
  | Pick<LiveInstanceNode, 'type' | 'childDomNodesCount'>
  | { type: Exclude<LiveNode['type'], InstanceType> }
  | null
  | undefined
