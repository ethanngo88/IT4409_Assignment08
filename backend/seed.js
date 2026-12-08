require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const Permission = require("./models/Permission");
const Role = require("./models/Role");
const User = require("./models/User");

const PERMISSIONS = [
  ["users:read", "Xem danh sách và chi tiết người dùng"],
  ["users:create", "Tạo người dùng"],
  ["users:update", "Sửa thông tin, khóa/mở khóa người dùng"],
  ["users:delete", "Xóa người dùng"],
  ["roles:read", "Xem role và quyền của role"],
  ["roles:create", "Tạo role"],
  ["roles:update", "Sửa role, thay bộ quyền của role"],
  ["roles:delete", "Xóa role"],
  ["roles:assign", "Gán / gỡ role cho người dùng"],
  ["permissions:read", "Xem danh mục quyền"],
].map(([code, description]) => ({ code, resource: code.split(":")[0], action: code.split(":")[1], description }));

// Ma trận quyền mục II.1.5
const ROLES = [
  { code: "super-admin", name: "Quản trị viên tối cao", isSystem: true, permissions: PERMISSIONS.map((p) => p.code),
    description: "Toàn quyền hệ thống" },
  { code: "user-manager", name: "Quản lý người dùng", isSystem: true,
    permissions: ["users:read", "users:create", "users:update", "roles:read", "roles:assign", "permissions:read"],
    description: "Quản lý tài khoản và gán vai trò" },
  { code: "auditor", name: "Kiểm toán viên", isSystem: true,
    permissions: ["users:read", "roles:read", "permissions:read"],
    description: "Chỉ xem người dùng, vai trò và danh mục quyền" },
  { code: "member", name: "Thành viên", isSystem: true, permissions: [],
    description: "Vai trò mặc định, không có quyền quản trị" },
  // Vai trò tự tạo (không phải hệ thống) — mục 1.11
  { code: "tro-giang", name: "Trợ giảng", isSystem: false, permissions: ["users:read", "roles:read"],
    description: "Hỗ trợ xem danh sách người dùng" },
];

// Dữ liệu tối thiểu (mục 1.11). Phần tử ĐẦU TIÊN được tạo SAU CÙNG để đứng đầu danh sách
// mặc định (sort=-createdAt).
// TODO trước khi nộp: thay mọi dòng có "[...]" bằng họ tên / email THẬT.
const USERS = [
  // Bản thân — super-admin. KIỂM TRA lại email sinh viên thật của bạn.
  { email: "anh.nd235259@sis.hust.edu.vn", fullName: "Ngô Đức Anh", phone: null, password: "Admin@2026", roles: ["super-admin"] },

  // Thành viên nhóm BTL — ít nhất 1 user-manager, 1 auditor (chính xác tên, email)
  { email: "thanhvien1@sis.hust.edu.vn", fullName: "[Họ tên thành viên nhóm 1]", password: "Member@2026", roles: ["user-manager"] },
  { email: "thanhvien2@sis.hust.edu.vn", fullName: "[Họ tên thành viên nhóm 2]", password: "Member@2026", roles: ["auditor"] },

  // Các bạn ngồi xung quanh — member (chính xác tên); 1 bạn được gán thêm vai trò tự tạo
  { email: "bancanh1@sis.hust.edu.vn", fullName: "[Họ tên bạn ngồi cạnh 1]", password: "Member@2026", roles: ["member", "tro-giang"] },
  { email: "bancanh2@sis.hust.edu.vn", fullName: "[Họ tên bạn ngồi cạnh 2]", password: "Member@2026", roles: ["member"] },
  { email: "bancanh3@sis.hust.edu.vn", fullName: "[Họ tên bạn ngồi cạnh 3]", password: "Member@2026", roles: ["member"] },

  // 4 tài khoản riêng cho giảng viên kiểm tra (báo cáo mục 1.2) — không dùng mật khẩu cá nhân.
  // Postman collection cũng đăng nhập bằng các tài khoản này.
  { email: "gv.admin@it4409.test", fullName: "Giảng viên Super Admin", password: "GvAdmin@2026", roles: ["super-admin"] },
  { email: "gv.manager@it4409.test", fullName: "Giảng viên User Manager", password: "GvManager@2026", roles: ["user-manager"] },
  { email: "gv.auditor@it4409.test", fullName: "Giảng viên Auditor", password: "GvAuditor@2026", roles: ["auditor"] },
  { email: "gv.member@it4409.test", fullName: "Giảng viên Member", password: "GvMember@2026", roles: ["member"] },
];

async function seed() {
  await mongoose.connect(process.env.MONGODB_URI);
  try {
    await Promise.all([Permission.deleteMany({}), Role.deleteMany({}), User.deleteMany({})]);
    await Promise.all([Permission.init(), Role.init(), User.init()]); // tạo unique index

    await Permission.insertMany(PERMISSIONS);
    const roles = await Role.insertMany(ROLES);
    const roleId = Object.fromEntries(roles.map((r) => [r.code, r._id]));

    // Tạo tuần tự theo thứ tự ngược để USERS[0] có createdAt mới nhất
    for (const u of [...USERS].reverse()) {
      await User.create({
        email: u.email, fullName: u.fullName, phone: u.phone ?? null,
        passwordHash: await bcrypt.hash(u.password, 10),
        roles: u.roles.map((code) => roleId[code]),
      });
    }
    console.log(`Đã tạo ${PERMISSIONS.length} quyền, ${roles.length} role, ${USERS.length} người dùng.`);
  } finally {
    await mongoose.disconnect();
  }
}

(async () => {
  try {
    await seed();
  } catch (err) {
    console.error("Seed lỗi:", err.message);
    process.exitCode = 1;
  }
})();
