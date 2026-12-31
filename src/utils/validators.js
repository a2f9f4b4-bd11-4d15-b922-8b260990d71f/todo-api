const AppError = require('./AppError');

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const isText = (value, max) =>
  typeof value === 'string' && value.trim() !== '' && value.trim().length <= max;

function assertValid(errors) {
  if (Object.keys(errors).length > 0) {
    throw new AppError(400, 'Dữ liệu không hợp lệ', errors);
  }
}

function validateRegister(body) {
  const { name, email, password } = body ?? {};
  const errors = {};
  if (!isText(name, 100)) errors.name = 'Tên là bắt buộc, tối đa 100 ký tự';
  if (!isText(email, 255) || !EMAIL_PATTERN.test(email.trim())) errors.email = 'Email không hợp lệ';
  // bcrypt chỉ dùng 72 byte đầu tiên của mật khẩu
  if (typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password) > 72) {
    errors.password = 'Mật khẩu phải có ít nhất 8 ký tự và không quá 72 byte';
  }
  assertValid(errors);
  return { name: name.trim(), email: email.trim().toLowerCase(), password };
}

function validateLogin(body) {
  const { email, password } = body ?? {};
  const errors = {};
  if (!isText(email, 255)) errors.email = 'Email là bắt buộc';
  if (typeof password !== 'string' || password === '') errors.password = 'Mật khẩu là bắt buộc';
  assertValid(errors);
  return { email: email.trim().toLowerCase(), password };
}

// partial = true khi cập nhật: chỉ kiểm tra các trường được gửi lên
function validateTodo(body, { partial = false } = {}) {
  const { title, description, completed } = body ?? {};
  const errors = {};
  const data = {};

  if (title !== undefined || !partial) {
    if (isText(title, 255)) data.title = title.trim();
    else errors.title = 'Tiêu đề là bắt buộc, tối đa 255 ký tự';
  }
  if (description !== undefined) {
    if (description === null || (typeof description === 'string' && description.length <= 5000)) {
      data.description = description;
    } else {
      errors.description = 'Mô tả phải là chuỗi, tối đa 5000 ký tự';
    }
  }
  if (completed !== undefined) {
    if (typeof completed === 'boolean') data.completed = completed;
    else errors.completed = 'completed phải là true hoặc false';
  }
  assertValid(errors);

  if (partial && Object.keys(data).length === 0) {
    throw new AppError(400, 'Cần gửi ít nhất một trường: title, description hoặc completed');
  }
  return data;
}

function parsePositiveInt(value, name, { fallback, max = 4294967295 } = {}) {
  if (value === undefined && fallback !== undefined) return fallback;
  const number = /^\d+$/.test(value) ? Number(value) : 0;
  if (number < 1 || number > max) {
    throw new AppError(400, `${name} phải là số nguyên từ 1 đến ${max}`);
  }
  return number;
}

function validateListQuery(query) {
  const { completed } = query;
  if (completed !== undefined && completed !== 'true' && completed !== 'false') {
    throw new AppError(400, 'completed phải là true hoặc false');
  }
  return {
    completed: completed === undefined ? undefined : completed === 'true',
    page: parsePositiveInt(query.page, 'page', { fallback: 1, max: 1000000 }),
    limit: parsePositiveInt(query.limit, 'limit', { fallback: 20, max: 100 }),
  };
}

module.exports = { validateRegister, validateLogin, validateTodo, validateListQuery, parsePositiveInt };
