const AppError = require('../utils/AppError');

function notFound(req, res) {
  res.status(404).json({ message: `Không tìm thấy ${req.method} ${req.path}` });
}

// Express nhận biết middleware xử lý lỗi qua đủ 4 tham số
function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  if (error instanceof AppError) {
    return res.status(error.status).json({ message: error.message, errors: error.errors });
  }
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'JSON không hợp lệ' });
  }
  // Các lỗi 4xx khác từ Express, ví dụ body quá lớn
  if (error.status >= 400 && error.status < 500) {
    return res.status(error.status).json({ message: 'Yêu cầu không hợp lệ' });
  }
  console.error(error);
  res.status(500).json({ message: 'Lỗi máy chủ' });
}

module.exports = { notFound, errorHandler };
