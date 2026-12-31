import mongoose from "mongoose";

export async function connectDB(uri) {
  await mongoose.connect(uri, {
    autoIndex: true,
  });
}

export async function disconnectDB() {
  await mongoose.connection.close();
}
