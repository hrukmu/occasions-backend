import { FlowChildJob } from 'bullmq'

export const transformParallelJobsToSequentialChildJobs = (inputArr: FlowChildJob[]): FlowChildJob[] => {
  const roots = []
  const nodeMap = new Map(inputArr.map((obj) => [obj.name, { ...obj }]))

  inputArr.forEach((node, index) => {
    if (index < inputArr.length - 1) {
      const parentNode = inputArr[index + 1]
      nodeMap.get(parentNode.name).children.push(nodeMap.get(node.name))
    } else {
      roots.push(nodeMap.get(node.name))
    }
  })

  return roots
}
