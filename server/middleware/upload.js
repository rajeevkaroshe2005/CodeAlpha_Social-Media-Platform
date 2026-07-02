const multer = require('multer');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const AppError = require('../utils/AppError');

/* ---------- Storage configuration ---------- */
const storage = multer.diskStorage({
  destination(_req, _file, cb) {
    cb(null, path.join(__dirname, '..', 'uploads'));
  },
  filename(_req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${uuidv4()}${ext}`);
  },
});

/* ---------- File filter: images only ---------- */
const ALLOWED_EXTENSIONS = ['.jpeg', '.jpg', '.png', '.gif', '.webp'];
const ALLOWED_MIMETYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/gif',
  'image/webp',
];

const fileFilter = (_req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  const mimeOk = ALLOWED_MIMETYPES.includes(file.mimetype);
  const extOk = ALLOWED_EXTENSIONS.includes(ext);

  if (mimeOk && extOk) {
    return cb(null, true);
  }
  return cb(
    new AppError('Only image files (jpeg, jpg, png, gif, webp) are allowed.', 400),
    false
  );
};

/* ---------- Multer instance ---------- */
const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
});

/* ---------- Exports ---------- */
const uploadAvatar = upload.single('avatar');
const uploadPost = upload.single('image');
const uploadCover = upload.single('coverImage');

module.exports = { uploadAvatar, uploadPost, uploadCover };
