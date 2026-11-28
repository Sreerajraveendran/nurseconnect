import { connectRedis as connect, disconnectRedis, getRedis, setRedis } from "@nurseconnect/common";
import env from "./env.js";

export const connectRedis = () => connect({ url: env.REDIS_URL, isProduction: env.isProduction });

export { disconnectRedis, getRedis, setRedis };
