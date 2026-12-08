const Role = require("../models/Role");
const User = require("../models/User");

const SUPER_ADMIN_CODE = "super-admin";
const sameId = (a, b) => String(a?._id ?? a) === String(b?._id ?? b);

// Những quyền trong danh sách mà người gọi KHÔNG có (dùng chống leo thang đặc quyền)
const missingPermissions = (codes, myPermissions) => [...new Set(codes)].filter((c) => !myPermissions.has(c));

// user có phải super-admin active cuối cùng không
async function isLastSuperAdmin(user) {
  const sa = await Role.findOne({ code: SUPER_ADMIN_CODE });
  if (!sa || !user.roles.some((r) => String(r._id || r) === String(sa._id))) return false;
  const others = await User.countDocuments({ _id: { $ne: user._id }, status: "active", roles: sa._id });
  return others === 0;
}

// Gỡ roleId khỏi user có làm mất super-admin active cuối cùng không (BR-04).
// Chỉ đúng khi role bị gỡ chính là super-admin VÀ user đang là super-admin active cuối cùng.
async function removesLastSuperAdmin(user, roleId) {
  if (user.status !== "active") return false;
  const sa = await Role.findOne({ code: SUPER_ADMIN_CODE });
  if (!sa || !sameId(sa._id, roleId)) return false;
  return isLastSuperAdmin(user);
}

module.exports = { missingPermissions, isLastSuperAdmin, removesLastSuperAdmin, sameId };
