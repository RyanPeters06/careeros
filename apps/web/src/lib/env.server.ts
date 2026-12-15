import "server-only";
import { parseServerEnv, type ServerEnv } from "./env";

export function serverEnv(): ServerEnv {
  return parseServerEnv(process.env);
}
