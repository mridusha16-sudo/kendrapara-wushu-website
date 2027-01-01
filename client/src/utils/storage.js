export function readSetting(key) {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

export function saveSetting(key, value) {
  try {
    window.localStorage.setItem(key, value)
  } catch {
    return
  }
}
