require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const { fail, detail } = require("./utils/http");

const app = express();
app.disable("x-powered-by");

// CORS: chỉ cho phép các origin trong danh sách trắng (KHÔNG dùng cors() mở cho mọi origin)
const allowed = (process.env.CORS_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
app.use(cors({
  origin: (origin, cb) => cb(null, !origin || allowed.includes(origin)),
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
  allowedHeaders: ["Authorization", "Content-Type"],
  exposedHeaders: ["Location"],
}));
app.use(express.json({ limit: "100kb" }));

// Routes
app.use("/api/v1", require("./routes/auth")); // /auth/tokens, /me
app.use("/api/v1/users", require("./routes/users"));
app.use("/api/v1/roles", require("./routes/roles"));
app.use("/api/v1/permissions", require("./routes/permissions"));

// 404 cho endpoint không tồn tại
app.use((req, res) => fail(res, 404, "ENDPOINT_NOT_FOUND", `Không có endpoint ${req.method} ${req.path}.`));

// Trường unique -> mã lỗi 409 tương ứng (BR-01)
const DUPLICATE_ERRORS = {
  email: ["EMAIL_ALREADY_EXISTS", "Email đã được sử dụng."],
  code: ["ROLE_CODE_EXISTS", "Mã vai trò đã tồn tại."],
};

// Error handler chung
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") return fail(res, 400, "MALFORMED_JSON", "Body không phải JSON hợp lệ.");
  if (err.type === "entity.too.large") return fail(res, 413, "PAYLOAD_TOO_LARGE", "Body vượt quá 100kb.");
  if (err.name === "ValidationError") {
    const details = Object.values(err.errors).map((e) =>
      detail(e.path, e.kind === "required" ? "REQUIRED" : "INVALID_VALUE", e.message));
    return fail(res, 400, "VALIDATION_ERROR", "Dữ liệu đầu vào không hợp lệ.", details);
  }
  if (err.name === "CastError") {
    return fail(res, 400, "VALIDATION_ERROR", "Dữ liệu đầu vào không hợp lệ.",
      [detail(err.path, "INVALID_VALUE", `Giá trị của '${err.path}' không hợp lệ.`)]);
  }
  if (err.code === 11000) {
    // Lưới an toàn khi 2 request ghi trùng cùng lúc: xác định trường bị trùng từ keyPattern
    const field = Object.keys(err.keyPattern || err.keyValue || {})[0];
    const [code, message] = DUPLICATE_ERRORS[field] || ["CONFLICT", "Dữ liệu bị trùng."];
    return fail(res, 409, code, message);
  }
  console.error(err); // chi tiết chỉ ghi log phía server
  fail(res, 500, "INTERNAL_ERROR", "Đã có lỗi phía server. Vui lòng thử lại sau.");
});

const PORT = Number(process.env.PORT || 3001);

async function start() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("Connected to MongoDB");
    app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
  } catch (err) {
    console.error("MongoDB Error:", err.message);
    process.exit(1);
  }
}

start();
