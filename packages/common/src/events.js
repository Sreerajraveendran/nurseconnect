import { EventEmitter } from "node:events";
import amqp from "amqplib";
import logger from "./logger.js";

/**
 * The platform event bus: services publish "something changed" events by
 * routing key (e.g. "shift.offer", "jobs.application") and others subscribe
 * with topic patterns ("shift.*", "#").
 *
 * With RABBITMQ_URL set, events go through one durable RabbitMQ topic
 * exchange and the connection heals itself after a broker restart. Without
 * it (tests, single-process dev) an in-process bus with the same topic
 * semantics is used, so code never has to care which one is live.
 *
 * Publishing never fails a request: an event that cannot be sent is logged.
 */
export const EXCHANGE = "nurseconnect.events";

/** AMQP topic matching: "*" is exactly one word, "#" zero or more. */
export function topicMatches(pattern, key) {
  const p = pattern.split(".");
  const k = key.split(".");
  const match = (i, j) => {
    if (i === p.length) return j === k.length;
    if (p[i] === "#") return match(i + 1, j) || (j < k.length && match(i, j + 1));
    if (j === k.length) return false;
    return (p[i] === "*" || p[i] === k[j]) && match(i + 1, j + 1);
  };
  return match(0, 0);
}

// ------------------------------------------------------------- in-process
function memoryBus() {
  const emitter = new EventEmitter();
  emitter.setMaxListeners(0);
  return {
    name: "memory",
    async publish(key, event) {
      // Asynchronous like a real broker, so publishers never run handlers inline.
      setImmediate(() => emitter.emit("event", key, event));
    },
    async subscribe(patterns, handler) {
      const listener = (key, event) => {
        if (patterns.some((pattern) => topicMatches(pattern, key))) {
          Promise.resolve(handler(event, key)).catch((error) => logger.error("Event handler failed", error));
        }
      };
      emitter.on("event", listener);
      return () => emitter.off("event", listener);
    },
    async close() {
      emitter.removeAllListeners();
    },
  };
}

// --------------------------------------------------------------- RabbitMQ
function rabbitBus(url, serviceName) {
  let connection = null;
  let channel = null;
  let closing = false;
  let retryMs = 1000;
  const subscriptions = []; // replayed after every reconnect

  async function bind({ patterns, handler, queue }) {
    // No queue name: an exclusive, auto-deleted queue per process, so every
    // instance receives every matching event (fan-out - e.g. each realtime
    // instance serves its own browsers). A name: a shared durable queue whose
    // messages are split between instances (work queue).
    const q = queue
      ? await channel.assertQueue(queue, { durable: true })
      : await channel.assertQueue("", { exclusive: true, autoDelete: true });
    for (const pattern of patterns) await channel.bindQueue(q.queue, EXCHANGE, pattern);
    await channel.consume(q.queue, (message) => {
      if (!message) return;
      let event;
      try {
        event = JSON.parse(message.content.toString());
      } catch {
        channel.ack(message);
        return;
      }
      Promise.resolve(handler(event, message.fields.routingKey))
        .catch((error) => logger.error("Event handler failed", error))
        .finally(() => channel?.ack(message));
    });
  }

  async function open() {
    connection = await amqp.connect(url, { clientProperties: { connection_name: serviceName } });
    connection.on("error", (error) => logger.error("RabbitMQ connection error", error.message));
    connection.on("close", () => {
      channel = null;
      connection = null;
      if (!closing) scheduleReconnect();
    });
    channel = await connection.createChannel();
    await channel.assertExchange(EXCHANGE, "topic", { durable: true });
    for (const subscription of subscriptions) await bind(subscription);
    retryMs = 1000;
    logger.info(`RabbitMQ connected (${serviceName})`);
  }

  function scheduleReconnect() {
    logger.warn(`RabbitMQ disconnected; retrying in ${retryMs / 1000}s`);
    setTimeout(() => {
      open().catch((error) => {
        logger.error("RabbitMQ reconnect failed", error.message);
        retryMs = Math.min(retryMs * 2, 30_000);
        scheduleReconnect();
      });
    }, retryMs).unref();
  }

  return {
    name: "rabbitmq",
    open,
    async publish(key, event) {
      if (!channel) {
        logger.warn(`Event ${key} dropped: RabbitMQ not connected`);
        return;
      }
      channel.publish(EXCHANGE, key, Buffer.from(JSON.stringify(event)), {
        contentType: "application/json",
        timestamp: Math.floor(Date.now() / 1000),
        appId: serviceName,
      });
    },
    async subscribe(patterns, handler, { queue } = {}) {
      const subscription = { patterns, handler, queue };
      subscriptions.push(subscription);
      if (channel) await bind(subscription);
      return () => {
        const index = subscriptions.indexOf(subscription);
        if (index >= 0) subscriptions.splice(index, 1);
      };
    },
    async close() {
      closing = true;
      await connection?.close().catch(() => {});
      logger.info("RabbitMQ connection closed");
    },
  };
}

// ------------------------------------------------------------------ public
let bus = memoryBus();

/**
 * Connects the process to RabbitMQ when `url` is set (keeps the in-process
 * bus otherwise). Call once at boot, before subscribing.
 */
export async function connectEvents({ url, serviceName, isProduction = false }) {
  if (!url) {
    const message = "RABBITMQ_URL is not set: events stay inside this process (no realtime updates across services)";
    if (isProduction) logger.warn(message);
    else logger.debug(message);
    return bus;
  }
  const rabbit = rabbitBus(url, serviceName);
  await rabbit.open();
  bus = rabbit;
  return bus;
}

/** For tests: swap the bus (e.g. a fresh in-process one). */
export function resetEvents() {
  bus = memoryBus();
  return bus;
}

/**
 * Publishes `{ type, at, ...payload }` under `key`. Never throws: losing a
 * "something changed" signal only delays a screen until its next refresh.
 */
export async function publishEvent(key, payload = {}) {
  try {
    await bus.publish(key, { type: key, at: new Date().toISOString(), ...payload });
  } catch (error) {
    logger.error(`Event ${key} not published`, error.message);
  }
}

/** Subscribes `handler(event, key)` to topic `patterns`; returns an unsubscribe function. */
export function subscribeEvents(patterns, handler, options) {
  return bus.subscribe([patterns].flat(), handler, options);
}

export async function closeEvents() {
  await bus.close();
}
