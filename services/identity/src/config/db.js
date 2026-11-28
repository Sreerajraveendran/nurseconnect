import mongoose from "mongoose";
import { connectMongo, disconnectMongo } from "@nurseconnect/common";
import env from "./env.js";

/** Opens the process's Mongoose connection before the HTTP listener binds. */
export const connectDatabase = () => connectMongo(mongoose, env.MONGODB_URI);
export const disconnectDatabase = () => disconnectMongo(mongoose);
