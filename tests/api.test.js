// Chạy trên database riêng (<DB_NAME>_test) nên không ảnh hưởng dữ liệu thật
require('dotenv').config({ path: require('node:path').join(__dirname, '../.env'), quiet: true });
process.env.DB_NAME = `${process.env.DB_NAME || 'todo_api'}_test`;
process.env.JWT_SECRET ||= 'chi-dung-cho-kiem-thu-chi-dung-cho-kiem-thu';

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const initDatabase = require('../database/init');
const pool = require('../src/config/db');
const app = require('../src/app');

const secret = process.env.JWT_SECRET;
let server;
let an;
let binh;

async function call(method, path, { token, body, raw } = {}) {
  const response = await fetch(`http://127.0.0.1:${server.address().port}/api${path}`, {
    method,
    headers: {
      ...(body !== undefined || raw ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: raw ?? (body === undefined ? undefined : JSON.stringify(body)),
  });
  return { status: response.status, body: await response.json() };
}

const account = (name) => ({ name, email: `${name}@example.com`, password: 'matkhau123' });

before(async () => {
  await initDatabase();
  await pool.query('DELETE FROM users');
  server = await new Promise((resolve) => {
    const instance = app.listen(0, '127.0.0.1', () => resolve(instance));
  });
  an = (await call('POST', '/auth/register', { body: account('an') })).body;
  binh = (await call('POST', '/auth/register', { body: account('binh') })).body;
});

after(async () => {
  server?.closeAllConnections();
  server?.close();
  await pool.end();
});

test('đăng ký: trả token, mã hóa mật khẩu, chuẩn hóa email', async () => {
  const result = await call('POST', '/auth/register', {
    body: { name: ' Chi ', email: ' Chi@Example.com ', password: 'matkhau123' },
  });
  assert.equal(result.status, 201);
  assert.deepEqual(result.body.user, { id: result.body.user.id, name: 'Chi', email: 'chi@example.com' });
  assert.ok(result.body.token);
  assert.ok(!JSON.stringify(result.body).includes('password'));

  const [[row]] = await pool.query('SELECT password_hash FROM users WHERE id = ?', [result.body.user.id]);
  assert.match(row.password_hash, /^\$2[aby]\$10\$/);
});

test('đăng ký: từ chối email trùng và dữ liệu sai', async () => {
  const duplicate = { ...account('an'), email: 'AN@example.com' };
  assert.equal((await call('POST', '/auth/register', { body: duplicate })).status, 409);

  const invalid = await call('POST', '/auth/register', { body: { name: '', email: 'sai', password: '123' } });
  assert.equal(invalid.status, 400);
  assert.deepEqual(Object.keys(invalid.body.errors), ['name', 'email', 'password']);

  assert.equal((await call('POST', '/auth/register')).status, 400);
  assert.equal((await call('POST', '/auth/register', { raw: '{sai' })).status, 400);
});

test('đăng nhập: đúng thì có token, sai thì cùng một thông báo', async () => {
  const { email, password } = account('an');
  const ok = await call('POST', '/auth/login', { body: { email: 'AN@example.com', password } });
  assert.equal(ok.status, 200);
  assert.equal((await call('GET', '/auth/me', { token: ok.body.token })).body.user.email, email);

  const wrongPassword = await call('POST', '/auth/login', { body: { email, password: 'saimatkhau' } });
  const unknownEmail = await call('POST', '/auth/login', { body: { email: 'la@example.com', password } });
  assert.equal(wrongPassword.status, 401);
  assert.deepEqual(wrongPassword, unknownEmail);

  // Gửi object thay cho chuỗi không vượt qua được bước kiểm tra
  const injected = await call('POST', '/auth/login', { body: { email: { email: 1 }, password: { a: 1 } } });
  assert.equal(injected.status, 400);
});

test('authMiddleware: chặn mọi API todo khi token thiếu hoặc sai', async () => {
  const subject = String(an.user.id);
  const badTokens = {
    'không có token': undefined,
    'token rác': 'abc',
    'sai chữ ký': jwt.sign({}, 'x'.repeat(40), { subject }),
    'hết hạn': jwt.sign({}, secret, { subject, expiresIn: -10 }),
    'thuật toán none': jwt.sign({}, '', { subject, algorithm: 'none' }),
    'tài khoản không tồn tại': jwt.sign({}, secret, { subject: '999999999' }),
  };
  for (const [name, token] of Object.entries(badTokens)) {
    assert.equal((await call('GET', '/auth/me', { token })).status, 401, name);
    assert.equal((await call('GET', '/todos', { token })).status, 401, name);
  }
  for (const [method, path] of [['POST', '/todos'], ['GET', '/todos/1'], ['PATCH', '/todos/1'], ['DELETE', '/todos/1']]) {
    assert.equal((await call(method, path)).status, 401, `${method} ${path}`);
  }
});

test('todo: tạo, xem, sửa, xóa', async () => {
  const { token } = an;
  const created = await call('POST', '/todos', { token, body: { title: ' Học Express ', description: 'Chương 1 📚' } });
  assert.equal(created.status, 201);
  const { todo } = created.body;
  assert.equal(todo.title, 'Học Express');
  assert.equal(todo.description, 'Chương 1 📚');
  assert.equal(todo.completed, false);
  assert.ok(Math.abs(Date.now() - new Date(todo.created_at)) < 60_000);

  const path = `/todos/${todo.id}`;
  assert.deepEqual((await call('GET', path, { token })).body.todo, todo);

  const updated = await call('PATCH', path, { token, body: { completed: true, user_id: binh.user.id } });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.todo.completed, true);
  assert.equal(updated.body.todo.title, 'Học Express');
  // Gửi lại đúng giá trị cũ vẫn thành công
  assert.equal((await call('PATCH', path, { token, body: { completed: true } })).status, 200);

  assert.equal((await call('DELETE', path, { token })).status, 200);
  assert.equal((await call('GET', path, { token })).status, 404);
  assert.equal((await call('DELETE', path, { token })).status, 404);
});

test('todo: từ chối dữ liệu sai', async () => {
  const { token } = an;
  for (const body of [{}, { title: '  ' }, { title: 'a'.repeat(256) }, { title: 'a', completed: 'yes' }]) {
    assert.equal((await call('POST', '/todos', { token, body })).status, 400);
  }
  assert.equal((await call('PATCH', '/todos/1', { token, body: {} })).status, 400);
  assert.equal((await call('GET', '/todos/abc', { token })).status, 400);
  for (const query of ['limit=101', 'limit=0', 'page=-1', 'completed=maybe']) {
    assert.equal((await call('GET', `/todos?${query}`, { token })).status, 400, query);
  }
  assert.equal((await call('GET', '/khong-co')).status, 404);
});

test('todo: người dùng không thấy và không sửa được dữ liệu của nhau', async () => {
  const { body } = await call('POST', '/todos', { token: an.token, body: { title: 'Riêng tư' } });
  const path = `/todos/${body.todo.id}`;
  const { token } = binh;
  assert.equal((await call('GET', path, { token })).status, 404);
  assert.equal((await call('PATCH', path, { token, body: { title: 'Đã sửa' } })).status, 404);
  assert.equal((await call('DELETE', path, { token })).status, 404);
  assert.equal((await call('GET', '/todos', { token })).body.pagination.total, 0);
  assert.equal((await call('GET', path, { token: an.token })).body.todo.title, 'Riêng tư');
});

test('todo: lọc và phân trang', async () => {
  const { token } = (await call('POST', '/auth/register', { body: account('dung') })).body;
  for (let i = 1; i <= 5; i++) {
    await call('POST', '/todos', { token, body: { title: `Việc ${i}`, completed: i % 2 === 0 } });
  }
  const page = (await call('GET', '/todos?page=2&limit=2', { token })).body;
  assert.deepEqual(page.todos.map((todo) => todo.title), ['Việc 3', 'Việc 2']);
  assert.deepEqual(page.pagination, { page: 2, limit: 2, total: 5, totalPages: 3 });
  assert.equal((await call('GET', '/todos?completed=true', { token })).body.pagination.total, 2);
  assert.equal((await call('GET', '/todos?completed=false', { token })).body.pagination.total, 3);
});
