import assert from 'node:assert/strict'
import test from 'node:test'
import { readSetting, saveSetting } from '../client/src/utils/storage.js'

function withWindow(value, callback) {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'window')
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value,
  })

  try {
    return callback()
  } finally {
    if (original) {
      Object.defineProperty(globalThis, 'window', original)
    } else {
      delete globalThis.window
    }
  }
}

test('readSetting returns null when browser storage is unavailable', () => {
  withWindow(
    {
      get localStorage() {
        throw new Error('Storage access is blocked')
      },
    },
    () => assert.equal(readSetting('theme'), null),
  )
})

test('saveSetting does not throw when browser storage is unavailable', () => {
  withWindow(
    {
      get localStorage() {
        throw new Error('Storage access is blocked')
      },
    },
    () => assert.doesNotThrow(() => saveSetting('theme', 'dark')),
  )
})

test('settings are read and saved when browser storage is available', () => {
  const settings = new Map()
  withWindow(
    {
      localStorage: {
        getItem: (key) => settings.get(key) ?? null,
        setItem: (key, value) => settings.set(key, value),
      },
    },
    () => {
      saveSetting('theme', 'dark')
      assert.equal(readSetting('theme'), 'dark')
    },
  )
})
