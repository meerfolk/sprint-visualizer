import * as fs from 'fs';
import * as path from 'path';

export interface Task {
  taskKey: string;
  summary: string;
  developWorkload: number;
  testWorkload: number;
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
    tasks: Task[];
  };
}

export function getWorkloadData(): ProcessedWorkloadData {
  const resultPath = path.join(process.cwd(), 'result.json');
  const data = fs.readFileSync(resultPath, 'utf8');
  const rawData: WorkloadData = JSON.parse(data);

  const processedData: ProcessedWorkloadData = {};

  Object.entries(rawData).forEach(([name, memberData]) => {
    processedData[name] = {
      testWorkload: memberData.testWorkload || 0,
      developWorkload: memberData.developWorkload || 0,
      totalWorkload: memberData.totalWorkload || 0,
      availableWorkload: memberData.avaliableWorkload || 0,
      tasks: memberData.tasks || []
    };
  });

  return processedData;
}
