export class BusyError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BusyError";
  }
}

export type Slots = <T>(work: () => Promise<T>) => Promise<T>;

/** Refuses more work than the computer should do at once, instead of queueing it. */
export function createSlots(limit: number, busyMessage: string): Slots {
  let running = 0;
  return async (work) => {
    if (running >= limit) throw new BusyError(busyMessage);
    running += 1;
    try {
      return await work();
    } finally {
      running -= 1;
    }
  };
}
