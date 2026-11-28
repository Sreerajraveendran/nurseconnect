/**
 * Uploads and serving with STORAGE_DRIVER=s3 (MinIO in compose). The S3 API is
 * replaced by an in-memory bucket via aws-sdk-client-mock, so this exercises
 * the real multer engine, lib-storage upload and GetObject streaming path.
 */
import { Readable } from "node:stream";
import { mockClient } from "aws-sdk-client-mock";
import {
  CreateBucketCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  HeadBucketCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { beforeEach, describe, expect, it, vi } from "vitest";

// Runs before the imports below are evaluated: storage picks its driver at import.
vi.hoisted(() => {
  process.env.STORAGE_DRIVER = "s3";
  process.env.S3_ENDPOINT = "http://minio.test:9000";
  process.env.S3_ACCESS_KEY_ID = "test";
  process.env.S3_SECRET_ACCESS_KEY = "test-secret";
});

const { default: storage } = await import("../src/config/storage.js");
const { PNG, bearer, registerNurse, registerRecruiter, useTestApp } = await import("./helpers.js");

const bucket = new Map(); // key -> { body: Buffer, contentType }
const s3 = mockClient(S3Client);

async function toBuffer(body) {
  if (Buffer.isBuffer(body) || body instanceof Uint8Array) return Buffer.from(body);
  if (typeof body === "string") return Buffer.from(body);
  const chunks = [];
  for await (const chunk of body) chunks.push(Buffer.from(chunk));
  return Buffer.concat(chunks);
}

function resetBucket({ exists = true } = {}) {
  bucket.clear();
  s3.reset();
  let created = exists;
  s3.on(HeadBucketCommand).callsFake(async () => {
    if (!created) throw Object.assign(new Error("NotFound"), { name: "NotFound", $metadata: { httpStatusCode: 404 } });
    return {};
  });
  s3.on(CreateBucketCommand).callsFake(async () => {
    created = true;
    return {};
  });
  s3.on(PutObjectCommand).callsFake(async (input) => {
    bucket.set(input.Key, { body: await toBuffer(input.Body), contentType: input.ContentType });
    return { ETag: '"etag"' };
  });
  s3.on(GetObjectCommand).callsFake(async ({ Key }) => {
    const object = bucket.get(Key);
    if (!object) throw Object.assign(new Error("NoSuchKey"), { name: "NoSuchKey", $metadata: { httpStatusCode: 404 } });
    return {
      Body: Readable.from([object.body]),
      ContentType: object.contentType,
      ContentLength: object.body.length,
    };
  });
  s3.on(ListObjectsV2Command).callsFake(async ({ Prefix }) => ({
    Contents: [...bucket.keys()].filter((k) => k.startsWith(Prefix ?? "")).map((Key) => ({ Key })),
    IsTruncated: false,
  }));
  s3.on(DeleteObjectCommand).callsFake(async ({ Key }) => {
    bucket.delete(Key);
    return {};
  });
}

const { api } = useTestApp();

beforeEach(() => resetBucket());

describe("S3 storage driver", () => {
  it("is selected from STORAGE_DRIVER", () => {
    expect(storage.name).toBe("s3");
  });

  it("creates the bucket on first boot only when it is missing", async () => {
    resetBucket({ exists: false });
    await storage.init();
    expect(s3.commandCalls(CreateBucketCommand)).toHaveLength(1);
    await storage.init();
    expect(s3.commandCalls(CreateBucketCommand)).toHaveLength(1);
  });

  it("stores a recruiter image in the bucket and serves it from /uploads", async () => {
    const { body } = await registerRecruiter(api, "hospital");
    const key = body.data.image.replace("/uploads/", "");
    expect(bucket.get(key)).toMatchObject({ contentType: "image/png" });
    expect(bucket.get(key).body.equals(PNG)).toBe(true);

    const res = await api().get(body.data.image);
    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toBe("image/png");
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(Buffer.from(res.body).equals(PNG)).toBe(true);
  });

  it("stores nurse certificates and complaint images under the same keys as disk mode", async () => {
    const nurse = await registerNurse(api);
    const updated = await api()
      .put(`/nurse/update/${nurse.id}`).set(bearer(nurse.token))
      .attach("Nursingcertificate", PNG, "cert.png");
    expect(bucket.has(updated.body.data.Nursingcertificate)).toBe(true);

    const complaint = await api()
      .post("/complaint/create").set(bearer(nurse.token))
      .field("complaint", "x").attach("images", PNG, "p.png");
    const stored = complaint.body.data.images[0];
    expect(stored).toMatch(/^uploads\//);
    expect(bucket.has(stored.replace("uploads/", ""))).toBe(true);
    expect((await api().get(`/${stored}`)).status).toBe(200);
  });

  it("404s missing objects and refuses keys that are not flat names", async () => {
    expect((await api().get("/uploads/does-not-exist.png")).status).toBe(404);
    expect((await api().get("/uploads/..%2Fsecret")).status).toBe(404);
    expect(s3.commandCalls(GetObjectCommand).map((c) => c.args[0].input.Key)).toEqual(["does-not-exist.png"]);
  });

  it("supports the seeder's put, list and remove", async () => {
    await storage.putObject("demo-a.svg", Buffer.from("<svg/>"), "image/svg+xml");
    await storage.putObject("other.png", PNG, "image/png");
    expect(await storage.listKeys("demo-")).toEqual(["demo-a.svg"]);
    await storage.removeObject("demo-a.svg");
    expect(await storage.listKeys("demo-")).toEqual([]);
  });
});
