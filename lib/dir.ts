import path from "node:path";

// Where live data is kept. On a host, set DATA_DIR to a persistent disk.
export const dataFile = (name: string) => path.join(process.env.DATA_DIR || process.cwd(), name);
