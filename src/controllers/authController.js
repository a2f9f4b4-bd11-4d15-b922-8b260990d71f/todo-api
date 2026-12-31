const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const pool = require('../config/db');
const AppError = require('../utils/AppError');
const { validateRegister, validateLogin } = require('../utils/validators');

const SALT_ROUNDS = 10;
// So sánh với hash này khi email không tồn tại, để thời gian phản hồi
// không tiết lộ email nào đã đăng ký
const DUMMY_HASH = bcrypt.hashSync('khong-ton-tai', SALT_ROUNDS);

function createToken(userId) {
  return jwt.sign({}, env.jwt.secret, {
    algorithm: 'HS256',
    subject: String(userId),
    expiresIn: env.jwt.expiresIn,
  });
}

async function register(req, res) {
  const { name, email, password } = validateRegister(req.body);
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  let result;
  try {
    [result] = await pool.execute(
      'INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)',
      [name, email, passwordHash],
    );
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') throw new AppError(409, 'Email đã được sử dụng');
    throw error;
  }

  res.status(201).json({
    message: 'Đăng ký thành công',
    user: { id: result.insertId, name, email },
    token: createToken(result.insertId),
  });
}

async function login(req, res) {
  const { email, password } = validateLogin(req.body);
  const [users] = await pool.execute(
    'SELECT id, name, email, password_hash FROM users WHERE email = ?',
    [email],
  );
  const user = users[0];
  const matches = await bcrypt.compare(password, user?.password_hash ?? DUMMY_HASH);
  if (!user || !matches) throw new AppError(401, 'Email hoặc mật khẩu không đúng');

  res.json({
    message: 'Đăng nhập thành công',
    user: { id: user.id, name: user.name, email: user.email },
    token: createToken(user.id),
  });
}

function me(req, res) {
  res.json({ user: req.user });
}

module.exports = { register, login, me };
