/**
 * Only for testing and Camunda jumpBack, jumpForward and saveChange API in workflows.controller
 * To delay some execution for some milli seconds
 */
export function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms)
  })
}
