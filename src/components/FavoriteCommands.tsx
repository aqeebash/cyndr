import type { Manager, Task, Variant } from '../data/types';

export interface FavoriteCommandEntry {
  key: string;
  task: Task;
  variant: Variant;
  manager?: Manager;
}
