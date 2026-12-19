const {
  functional, useState, useEffect, useRef, useLayoutEffect, useMemo, useCallback,
  createContext, useContext,
} = require('./lib/virtual/functional')

module.exports = {
  html: require('./lib/virtual/html'),
  render: require('./lib/dom/render'),
  functional,
  useState,
  useEffect,
  useRef,
  useLayoutEffect,
  useMemo,
  useCallback,
  createContext,
  useContext,
}
