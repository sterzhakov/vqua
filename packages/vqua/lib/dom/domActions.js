const { TEXT_TYPE, TAG_TYPE } = require('../constants/nodeTypes')
const sortProps = require('./sortProps')
const events = require('./events')
const diffProps = require('./diffProps')
const { removeDomRef } = require('../virtual/refs')

const listenersByNode = new WeakMap()

const updateProps = (domNode, liveProps, templateProps, isPropsEqual) => {

  const sortedLiveProps = sortProps(liveProps)
  const sortedTemplateProps = sortProps(templateProps)

  updateElementProps(
    domNode,
    sortedLiveProps.elementProps,
    sortedTemplateProps.elementProps,
    isPropsEqual
  )

  updateEventProps(
    domNode,
    sortedLiveProps.eventProps,
    sortedTemplateProps.eventProps,
    isPropsEqual
  )

}

const updateEventProps = (domNode, liveProps, templateProps, isPropsEqual) => {

  const { addProps, removeProps } =
    diffProps(
      liveProps,
      templateProps,
      isPropsEqual
    )

  removeProps.forEach(prop => removeEventProp(domNode, prop))
  addProps.forEach(prop => addEventProp(domNode, prop))

}

const updateElementProps = (domNode, liveProps, templateProps, isPropsEqual) => {

  const { addProps, removeProps } =
    diffProps(
      liveProps,
      templateProps,
      isPropsEqual
    )

  addProps.forEach((prop) => {

    const isPropsForAdd = (
      typeof prop.value == 'string' ||
      typeof prop.value == 'number' ||
      prop.value == true
    )

    if (isPropsForAdd) {

      const booleanProp = (prop.value === true) ? { value: '' } : {}

      const filteredProp = Object.assign({}, prop, booleanProp)

      addElementProp(domNode, filteredProp)

    } else {

      removeElementProp(domNode, prop)

    }

  })

  removeProps.forEach(prop => removeElementProp(domNode, prop))

}

const addElementProp = (domNode, prop) => {

  domNode.setAttribute(prop.key, prop.value)

}

const removeElementProp = (domNode, prop) => {

  domNode.removeAttribute(prop.key)

}

const addEventProp = (domNode, prop) => {

  const event = events[prop.key]
  domNode.addEventListener(event, prop.value)

  let listeners = listenersByNode.get(domNode)
  if (!listeners) {
    listeners = new Map()
    listenersByNode.set(domNode, listeners)
  }
  listeners.set(event, prop.value)

}

const removeEventProp = (domNode, prop) => {

  const event = events[prop.key]
  domNode.removeEventListener(event, prop.value)

  const listeners = listenersByNode.get(domNode)
  if (listeners && listeners.get(event) === prop.value) listeners.delete(event)

}

const disposeDomSubtree = (domNode) => {
  removeDomRef(domNode)
  const listeners = listenersByNode.get(domNode)
  if (listeners) {
    for (const [event, listener] of listeners) {
      domNode.removeEventListener(event, listener)
    }
    listenersByNode.delete(domNode)
  }

  for (const child of domNode.children || []) disposeDomSubtree(child)
}

const createElement = (templateNode) => {

  switch (templateNode.type) {

    case TAG_TYPE: {

      const element = document.createElement(templateNode.tag)

      updateProps(element, {}, templateNode.props)

      return element
    }

    case TEXT_TYPE: {

      const element = document.createTextNode(templateNode.text)

      return element
    }

    default: {

      throw new Error('Unknown template node type:', templateNode.type)

    }

  }

}

const insertAt = (domNode, parentDomNode, order) => {

  const beforeDomNode =
    parentDomNode.childNodes[order]
      ? parentDomNode.childNodes[order]
      : parentDomNode.childNodes[parentDomNode.childNodes.length]

  parentDomNode.insertBefore(domNode, beforeDomNode)

}

module.exports = {
  updateProps,
  updateEventProps,
  updateElementProps,
  addElementProp,
  removeElementProp,
  addEventProp,
  removeEventProp,
  disposeDomSubtree,
  createElement,
  insertAt
}
