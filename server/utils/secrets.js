const crypto = require("crypto");

let ephemeralJwtSecret = null;
let ephemeralEncryptionSecret = null;

const getJwtSecret = () => {
  if (process.env.JWT_SECRET) {
    return process.env.JWT_SECRET;
  }
  if (!ephemeralJwtSecret) {
    ephemeralJwtSecret = crypto.randomBytes(32).toString("hex");
    console.warn(
      "⚠️  JWT_SECRET is not set — using an ephemeral in-memory secret. Sessions will reset on restart."
    );
  }
  return ephemeralJwtSecret;
};

const getEncryptionSecret = () => {
  if (process.env.ENCRYPTION_SECRET) {
    return process.env.ENCRYPTION_SECRET;
  }
  if (!ephemeralEncryptionSecret) {
    ephemeralEncryptionSecret = crypto.randomBytes(32).toString("hex");
    console.warn(
      "⚠️  ENCRYPTION_SECRET is not set — using an ephemeral in-memory key. Set ENCRYPTION_SECRET in production to keep encrypted records readable across restarts."
    );
  }
  return ephemeralEncryptionSecret;
};

const safeEqual = (a, b) => {
  if (typeof a !== "string" || typeof b !== "string") {
    return false;
  }
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) {
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
};

module.exports = { getJwtSecret, getEncryptionSecret, safeEqual };
