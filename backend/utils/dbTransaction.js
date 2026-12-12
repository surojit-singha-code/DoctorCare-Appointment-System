const mongoose = require("mongoose");

let replicaSetSupported = null;

async function supportsTransactions() {
  if (replicaSetSupported !== null) return replicaSetSupported;
  try {
    const hello = await mongoose.connection.db.admin().command({ hello: 1 });
    replicaSetSupported = Boolean(hello.setName || hello.msg === "isdbgrid");
  } catch {
    replicaSetSupported = false;
  }
  return replicaSetSupported;
}

/**
 * Runs a callback inside a MongoDB transaction when running on a replica set / mongos,
 * and falls back cleanly on standalone MongoDB instances while keeping session optional.
 */
async function runInTransaction(work) {
  if (!(await supportsTransactions())) {
    return work(null);
  }
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
}

module.exports = { runInTransaction };
