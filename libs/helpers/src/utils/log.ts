export function getLogName() {
  const err = new Error()
  try {
    return /at \w+\.(\w+)/.exec(err.stack.split('\n')[2])[0].replace('at ', '') // return class name and method name
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
  } catch (e) {
    return 'Unknown'
  }
}
