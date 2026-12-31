const pool = require('../config/db');
const AppError = require('../utils/AppError');
const { validateTodo, validateListQuery, parsePositiveInt } = require('../utils/validators');

const COLUMNS = 'id, title, description, completed, created_at, updated_at';

// MySQL lưu BOOLEAN dưới dạng 0/1
const toTodo = (row) => ({ ...row, completed: Boolean(row.completed) });

// Mọi truy vấn đều lọc theo user_id: công việc của người khác được coi như không tồn tại
async function findTodo(id, userId) {
  const [rows] = await pool.execute(
    `SELECT ${COLUMNS} FROM todos WHERE id = ? AND user_id = ?`,
    [id, userId],
  );
  if (rows.length === 0) throw new AppError(404, 'Không tìm thấy công việc');
  return toTodo(rows[0]);
}

async function list(req, res) {
  const { completed, page, limit } = validateListQuery(req.query);
  const where = completed === undefined ? 'user_id = ?' : 'user_id = ? AND completed = ?';
  const params = completed === undefined ? [req.user.id] : [req.user.id, completed];

  const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM todos WHERE ${where}`, params);
  const [rows] = await pool.query(
    `SELECT ${COLUMNS} FROM todos WHERE ${where} ORDER BY id DESC LIMIT ? OFFSET ?`,
    [...params, limit, (page - 1) * limit],
  );

  res.json({
    todos: rows.map(toTodo),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
}

async function getOne(req, res) {
  const id = parsePositiveInt(req.params.id, 'id');
  res.json({ todo: await findTodo(id, req.user.id) });
}

async function create(req, res) {
  const { title, description = null, completed = false } = validateTodo(req.body);
  const [result] = await pool.execute(
    'INSERT INTO todos (user_id, title, description, completed) VALUES (?, ?, ?, ?)',
    [req.user.id, title, description, completed],
  );
  res.status(201).json({
    message: 'Đã tạo công việc',
    todo: await findTodo(result.insertId, req.user.id),
  });
}

async function update(req, res) {
  const id = parsePositiveInt(req.params.id, 'id');
  // changes chỉ gồm title, description, completed đã qua kiểm tra
  const changes = validateTodo(req.body, { partial: true });
  await pool.query('UPDATE todos SET ? WHERE id = ? AND user_id = ?', [changes, id, req.user.id]);
  res.json({ message: 'Đã cập nhật công việc', todo: await findTodo(id, req.user.id) });
}

async function remove(req, res) {
  const id = parsePositiveInt(req.params.id, 'id');
  const [result] = await pool.execute(
    'DELETE FROM todos WHERE id = ? AND user_id = ?',
    [id, req.user.id],
  );
  if (result.affectedRows === 0) throw new AppError(404, 'Không tìm thấy công việc');
  res.json({ message: 'Đã xóa công việc' });
}

module.exports = { list, getOne, create, update, remove };
