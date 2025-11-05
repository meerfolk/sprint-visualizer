import * as fs from "fs";
import * as path from "path";

export interface Task {
  taskKey: string;
  summary: string;
  developWorkload: number;
  testWorkload: number;
  status: string;
}

export interface TeamMember {
  avaliableWorkload: number;
  testWorkload: number;
  developWorkload: number;
  totalWorkload: number;
  tasks: Task[];
}

export interface WorkloadData {
  [name: string]: TeamMember;
}

export interface ProcessedWorkloadData {
  [name: string]: {
    testWorkload: number;
    developWorkload: number;
    totalWorkload: number;
    availableWorkload: number;
    tasks: { [taskId: string]: Task };
  };
}

export function getWorkloadData(showChanges: boolean = true): ProcessedWorkloadData & { addedTasks?: Task[]; removedTasks?: Task[] } {
  const resultPath = path.join(process.cwd(), "result.json");
  const result1Path = path.join(process.cwd(), "result1.json");

  // Read base data from result.json
  const baseData = fs.readFileSync(resultPath, "utf8");
  const baseRawData: WorkloadData = JSON.parse(baseData);

  // Read new data from result1.json
  const newData = fs.readFileSync(result1Path, "utf8");
  const newRawData: WorkloadData = JSON.parse(newData);

  const processedData: ProcessedWorkloadData = {};

  Object.entries(newRawData).forEach(([name, memberData]) => {
    // Convert tasks array to object with taskKey as key
    const tasksObject: { [taskId: string]: Task } = {};
    if (memberData.tasks) {
      memberData.tasks.forEach(task => {
        tasksObject[task.taskKey] = task;
      });
    }

    processedData[name] = {
      testWorkload: memberData.testWorkload || 0,
      developWorkload: memberData.developWorkload || 0,
      totalWorkload: memberData.totalWorkload || 0,
      availableWorkload: memberData.avaliableWorkload || 0,
      tasks: tasksObject,
    };
  });

  if (showChanges) {
    // Compare tasks between base and new data
    const allBaseTasks: Task[] = [];
    const allNewTasks: Task[] = [];

    // Collect all tasks from base data
    Object.values(baseRawData).forEach(memberData => {
      if (memberData.tasks) {
        allBaseTasks.push(...memberData.tasks);
      }
    });

    // Collect all tasks from new data
    Object.values(newRawData).forEach(memberData => {
      if (memberData.tasks) {
        allNewTasks.push(...memberData.tasks);
      }
    });

    // Find added tasks (in new data but not in base data)
    const addedTasks = allNewTasks.filter(newTask =>
      !allBaseTasks.some(baseTask => baseTask.taskKey === newTask.taskKey)
    );

    // Find removed tasks (in base data but not in new data)
    const removedTasks = allBaseTasks.filter(baseTask =>
      !allNewTasks.some(newTask => newTask.taskKey === baseTask.taskKey)
    );

    return Object.assign(processedData, { addedTasks, removedTasks });
  }

  return processedData;
}
