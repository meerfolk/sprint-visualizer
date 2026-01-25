import { StorageService } from "../infrastructure/storage.interface";

const OBJECT_KEY = "sprint.json";

export enum TaskType {
  BASE = "base",
  NEW = "new",
  REMOVED = "removed",
}

export interface Task {
  taskKey: string;
  summary: string;
  developWorkload: number;
  testWorkload: number;
  status: string;
  type: TaskType;
}

export interface TeamMember {
  availableWorkload: number;
  testWorkload: number;
  developWorkload: number;
  totalWorkload: number;
  tasks: Task[];
}

export interface WorkloadData {
  [name: string]: TeamMember;
}

export interface ProcessedWorkloadData {
  [name: string]: TeamMember;
}

export interface SprintComparisonData {
  base: ProcessedWorkloadData;
  new: ProcessedWorkloadData;
}

interface SprintData {
  new?: WorkloadData;
  base: WorkloadData;
}

async function getWorkloadData(
  sprintRawData: SprintData,
  showChanges: boolean = true,
): Promise<ProcessedWorkloadData & { addedTasks?: Task[]; removedTasks?: Task[] }> {
  let { new: newRawData, base: baseRawData } = sprintRawData;

  if (!newRawData) {
    newRawData = baseRawData;
  }

  const processedData: ProcessedWorkloadData = {};

  const newTaskMap: Map<string, Set<string>> = new Map();
  const baseTaskMap: Map<string, Set<string>> = new Map();

  Object.entries(newRawData).forEach(([name, memberData]) => {
    // Convert tasks array to object with taskKey as key
    const tasksObject: { [taskId: string]: Task } = {};
    const taskMapSet = new Set<string>();
    if (memberData.tasks) {
      memberData.tasks.forEach((task) => {
        taskMapSet.add(task.taskKey);
        tasksObject[task.taskKey] = task;
      });
    }

    newTaskMap.set(name, taskMapSet);
    processedData[name] = memberData;
  });

  Object.entries(baseRawData).forEach(([name, memberData]) => {
    const taskMapSet = new Set<string>();
    if (memberData.tasks) {
      memberData.tasks.forEach((task) => {
        taskMapSet.add(task.taskKey);
      });
    }

    baseTaskMap.set(name, taskMapSet);
  });

  Object.entries(processedData).forEach(([name, memberData]) => {
    const { tasks } = memberData;

    const typedTasks: Task[] = tasks.map((task) => {
      const isAdded =
        !baseTaskMap.has(task.taskKey) && newTaskMap.has(task.taskKey);
      const isDeleted =
        baseTaskMap.has(task.taskKey) && !newTaskMap.has(task.taskKey);

      const type: TaskType =
        !isAdded && !isDeleted
          ? TaskType.BASE
          : isAdded
            ? TaskType.NEW
            : TaskType.REMOVED;

      return {
        ...task,
        type,
      };
    });

    processedData[name].tasks = typedTasks;
  });

  return processedData;
}

export async function getSprintComparison(storageService: StorageService): Promise<SprintComparisonData> {
  const sprintRawDataText = await storageService.getObject(OBJECT_KEY);
  const sprintRawData: SprintData = JSON.parse(sprintRawDataText);

  let { base: baseRawData } = sprintRawData;
  const newProcessedData = await getWorkloadData(sprintRawData);

  return {
    base: baseRawData,
    new: newProcessedData,
  };
}
