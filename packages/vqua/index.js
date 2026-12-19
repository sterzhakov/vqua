const { functional, useState, useEffect } = require('./lib/virtual/functional')

module.exports = {
  html: require('./lib/virtual/html'),
  render: require('./lib/dom/render'),
  functional,
  useState,
  useEffect,
}
