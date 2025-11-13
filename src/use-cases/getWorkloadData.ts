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

export interface SprintComparisonData {
  base: ProcessedWorkloadData;
  new: ProcessedWorkloadData;
  changes: {
    added: Task[];
    removed: Task[];
  };
}

export function getWorkloadData(
  showChanges: boolean = true,
): ProcessedWorkloadData & { addedTasks?: Task[]; removedTasks?: Task[] } {
  const sprintPath = path.join(process.cwd(), "sprint.json");

  const sprintRawData = JSON.parse(fs.readFileSync(sprintPath, "utf8"));
  let { new: newRawData, base: baseRawData } = sprintRawData as {
    new?: WorkloadData;
    base: WorkloadData;
  };

  if (!newRawData) {
    newRawData = baseRawData;
  }

  const processedData: ProcessedWorkloadData = {};

  const taskMap: Map<string, Set<string>> = new Map();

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

    taskMap.set(name, taskMapSet);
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
    Object.entries(baseRawData).forEach(([name, memberData]) => {
      if (memberData.tasks) {
        // memberData.tasks.forEach((task) => {
        //   const set = taskMap.get(name);
        //   if (set && !set.has(task.taskKey)) {
        //     processedData[name].tasks[task.taskKey] = task;
        //   }
        // });
        allBaseTasks.push(...memberData.tasks);
      }
    });

    // Collect all tasks from new data
    Object.values(newRawData).forEach((memberData) => {
      if (memberData.tasks) {
        allNewTasks.push(...memberData.tasks);
      }
    });

    // Find added tasks (in new data but not in base data)
    const addedTasks = allNewTasks.filter(
      (newTask) =>
        !allBaseTasks.some((baseTask) => baseTask.taskKey === newTask.taskKey),
    );

    // Find removed tasks (in base data but not in new data)
    const removedTasks = allBaseTasks.filter(
      (baseTask) =>
        !allNewTasks.some((newTask) => newTask.taskKey === baseTask.taskKey),
    );

    return Object.assign(processedData, { addedTasks, removedTasks });
  }

  return processedData;
}

export function getSprintComparison(): SprintComparisonData {
  const sprintPath = path.join(process.cwd(), "sprint.json");

  const sprintRawData = JSON.parse(fs.readFileSync(sprintPath, "utf8"));
  let { new: newRawData, base: baseRawData } = sprintRawData as {
    new?: WorkloadData;
    base: WorkloadData;
  };

  if (!newRawData) {
    newRawData = baseRawData;
  }

  // Process base data
  const baseProcessedData: ProcessedWorkloadData = {};
  Object.entries(baseRawData).forEach(([name, memberData]) => {
    const tasksObject: { [taskId: string]: Task } = {};
    if (memberData.tasks) {
      memberData.tasks.forEach((task) => {
        tasksObject[task.taskKey] = task;
      });
    }

    baseProcessedData[name] = {
      testWorkload: memberData.testWorkload || 0,
      developWorkload: memberData.developWorkload || 0,
      totalWorkload: memberData.totalWorkload || 0,
      availableWorkload: memberData.avaliableWorkload || 0,
      tasks: tasksObject,
    };
  });

  // Process new data
  const newProcessedData: ProcessedWorkloadData = {};
  Object.entries(newRawData).forEach(([name, memberData]) => {
    const tasksObject: { [taskId: string]: Task } = {};
    if (memberData.tasks) {
      memberData.tasks.forEach((task) => {
        tasksObject[task.taskKey] = task;
      });
    }

    newProcessedData[name] = {
      testWorkload: memberData.testWorkload || 0,
      developWorkload: memberData.developWorkload || 0,
      totalWorkload: memberData.totalWorkload || 0,
      availableWorkload: memberData.avaliableWorkload || 0,
      tasks: tasksObject,
    };
  });

  // Calculate changes
  const allBaseTasks: Task[] = [];
  const allNewTasks: Task[] = [];

  Object.values(baseRawData).forEach((memberData) => {
    if (memberData.tasks) {
      allBaseTasks.push(...memberData.tasks);
    }
  });

  Object.values(newRawData).forEach((memberData) => {
    if (memberData.tasks) {
      allNewTasks.push(...memberData.tasks);
    }
  });

  const addedTasks = allNewTasks.filter(
    (newTask) =>
      !allBaseTasks.some((baseTask) => baseTask.taskKey === newTask.taskKey),
  );

  const removedTasks = allBaseTasks.filter(
    (baseTask) =>
      !allNewTasks.some((newTask) => newTask.taskKey === baseTask.taskKey),
  );

  return {
    base: baseProcessedData,
    new: newProcessedData,
    changes: {
      added: addedTasks,
      removed: removedTasks,
    },
  };
}
