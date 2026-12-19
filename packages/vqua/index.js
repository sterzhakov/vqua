const { functional, useState, useEffect } = require('./lib/virtual/functional')

module.exports = {
  Component: require('./lib/virtual/Component'),
  html: require('./lib/virtual/html'),
  render: require('./lib/dom/render'),
  functional,
  useState,
  useEffect,
}
