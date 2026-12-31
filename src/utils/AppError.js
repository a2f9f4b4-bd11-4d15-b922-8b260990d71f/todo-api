// Lỗi có chủ đích, được trả thẳng về cho client
class AppError extends Error {
  constructor(status, message, errors) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

module.exports = AppError;
