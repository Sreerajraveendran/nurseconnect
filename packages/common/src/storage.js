import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import express from "express";
import {
  CreateBucketCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  HeadBucketCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { Upload } from "@aws-sdk/lib-storage";
import logger from "./logger.js";

/**
 * File storage for uploads, behind one interface with two drivers:
 *
 *   disk - files under UPLOAD_DIR on local disk (single instance; the default)
 *   s3   - an S3-compatible bucket (MinIO in compose, or AWS S3)
 *
 * Either way a stored file is identified by a flat generated key such as
 * "1732790000000-9f86d081884c7d65.png", and is served at /uploads/<key>. The
 * key is what the database records, so switching drivers changes no data.
 */

const EXTENSION_BY_MIME = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "application/pdf": ".pdf",
};

/** Generated keys are flat and simple; anything else is not a stored file. */
const KEY_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

/**
 * Keys are generated, never derived from `file.originalname`. Client-supplied
 * names are the path-traversal vector, and these files are served back out.
 */
export function generateKey(file) {
  const ext =
    EXTENSION_BY_MIME[file.mimetype] ??
    path.extname(file.originalname ?? "").toLowerCase().replace(/[^a-z0-9.]/g, "");
  return `${Date.now()}-${crypto.randomBytes(8).toString("hex")}${ext}`;
}

/** Headers that stop an uploaded file from ever being run as a script. */
function setSafeHeaders(res) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Content-Disposition", "inline");
}

// ------------------------------------------------------------------- disk
function diskDriver({ uploadDir = "uploads" } = {}) {
  const root = path.resolve(process.cwd(), uploadDir);

  return {
    name: "disk",

    async init() {
      fs.mkdirSync(root, { recursive: true });
    },

    multerEngine: {
      _handleFile(_req, file, cb) {
        const key = generateKey(file);
        fs.mkdirSync(root, { recursive: true });
        const target = path.join(root, key);
        pipeline(file.stream, fs.createWriteStream(target))
          .then(() => cb(null, { filename: key, path: target, size: fs.statSync(target).size }))
          .catch(cb);
      },
      _removeFile(_req, file, cb) {
        fs.rm(path.join(root, file.filename), { force: true }, cb);
      },
    },

    serve() {
      return express.static(root, { setHeaders: setSafeHeaders });
    },

    async putObject(key, body) {
      fs.mkdirSync(root, { recursive: true });
      fs.writeFileSync(path.join(root, key), body);
    },

    async listKeys(prefix) {
      if (!fs.existsSync(root)) return [];
      return fs.readdirSync(root).filter((name) => name.startsWith(prefix));
    },

    async removeObject(key) {
      fs.rmSync(path.join(root, key), { force: true });
    },
  };
}

// --------------------------------------------------------------------- s3
export function createS3Client(s3 = {}) {
  return new S3Client({
    region: s3.region ?? "us-east-1",
    endpoint: s3.endpoint,
    // Local S3 servers serve buckets by path (http://host:port/bucket/key).
    forcePathStyle: s3.forcePathStyle ?? true,
    credentials:
      s3.accessKeyId && s3.secretAccessKey
        ? { accessKeyId: s3.accessKeyId, secretAccessKey: s3.secretAccessKey }
        : undefined, // fall back to the default AWS credential chain
  });
}

function s3Driver({ s3 = {} } = {}, client = createS3Client(s3)) {
  const Bucket = s3.bucket ?? "nurseconnect-uploads";

  return {
    name: "s3",

    /** Creates the bucket on first boot so a fresh MinIO needs no manual setup. */
    async init() {
      try {
        await client.send(new HeadBucketCommand({ Bucket }));
      } catch (error) {
        const status = error?.$metadata?.httpStatusCode;
        if (status !== 404 && error?.name !== "NotFound") throw error;
        await client.send(new CreateBucketCommand({ Bucket }));
        logger.info(`Created storage bucket "${Bucket}"`);
      }
    },

    multerEngine: {
      _handleFile(_req, file, cb) {
        const key = generateKey(file);
        let size = 0;
        file.stream.on("data", (chunk) => {
          size += chunk.length;
        });
        new Upload({
          client,
          params: { Bucket, Key: key, Body: file.stream, ContentType: file.mimetype },
        })
          .done()
          .then(() => cb(null, { filename: key, size }))
          .catch(cb);
      },
      _removeFile(_req, file, cb) {
        client
          .send(new DeleteObjectCommand({ Bucket, Key: file.filename }))
          .then(() => cb(null), cb);
      },
    },

    /**
     * Streams objects out of the private bucket. Proxying through the API keeps
     * the bucket closed to the internet and the URLs identical to disk mode.
     */
    serve() {
      return async function serveObject(req, res, next) {
        if (req.method !== "GET" && req.method !== "HEAD") return next();
        const key = decodeURIComponent(req.path.replace(/^\//, ""));
        if (!KEY_PATTERN.test(key)) return next();

        try {
          const object = await client.send(new GetObjectCommand({ Bucket, Key: key }));
          setSafeHeaders(res);
          if (object.ContentType) res.setHeader("Content-Type", object.ContentType);
          if (object.ContentLength != null) res.setHeader("Content-Length", object.ContentLength);
          if (object.ETag) res.setHeader("ETag", object.ETag);
          if (object.LastModified) res.setHeader("Last-Modified", object.LastModified.toUTCString());
          res.setHeader("Cache-Control", "public, max-age=0");
          if (req.method === "HEAD") return res.end();
          const body = object.Body instanceof Readable ? object.Body : Readable.from(object.Body);
          return pipeline(body, res).catch(next);
        } catch (error) {
          if (error?.name === "NoSuchKey" || error?.$metadata?.httpStatusCode === 404) return next();
          return next(error);
        }
      };
    },

    async putObject(key, body, contentType) {
      await client.send(new PutObjectCommand({ Bucket, Key: key, Body: body, ContentType: contentType }));
    },

    async listKeys(prefix) {
      const keys = [];
      let ContinuationToken;
      do {
        const page = await client.send(
          new ListObjectsV2Command({ Bucket, Prefix: prefix, ContinuationToken }),
        );
        for (const item of page.Contents ?? []) keys.push(item.Key);
        ContinuationToken = page.IsTruncated ? page.NextContinuationToken : undefined;
      } while (ContinuationToken);
      return keys;
    },

    async removeObject(key) {
      await client.send(new DeleteObjectCommand({ Bucket, Key: key }));
    },
  };
}

/**
 * Picks the driver from `config.driver` ("disk" | "s3").
 *
 *   createStorage({ driver, uploadDir, s3: { endpoint, region, bucket,
 *                   accessKeyId, secretAccessKey, forcePathStyle } })
 *
 * Multer's engine must exist when route files are imported, so services build
 * this at import time; `init()` (mkdir / create bucket) is awaited at boot.
 */
export function createStorage(config = {}) {
  return config.driver === "s3" ? s3Driver(config) : diskDriver(config);
}

export { diskDriver, s3Driver };
