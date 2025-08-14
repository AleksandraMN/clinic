import express from 'express';
import { protect } from '../middleware/auth.js';
import Application from '../models/Application.js';

const router = express.Router();

function escapeRegex(text = '') {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const ALLOWED_SORT = ['createdAt', 'fullName', 'phoneNumber']; // расширьте по необходимости
const MAX_LIMIT = 100;

// GET /api/applications
router.get('/', protect, async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(MAX_LIMIT, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const search = (req.query.search || '').trim();
    const sortBy = ALLOWED_SORT.includes(req.query.sortBy) ? req.query.sortBy : 'createdAt';
    const order = req.query.order === 'asc' ? 1 : -1;

    const query = {};
    if (search) {
      const regex = new RegExp(escapeRegex(search), 'i');
      query.$or = [
        { fullName: { $regex: regex } },
        { phoneNumber: { $regex: regex } }
      ];
    }

    const skip = (page - 1) * limit;
    const sort = { [sortBy]: order };

    // Параллельно выполняем поиск и подсчёт
    const [applications, total] = await Promise.all([
      Application.find(query).sort(sort).skip(skip).limit(limit).lean(),
      Application.countDocuments(query)
    ]);

    res.json({
      applications,
      total,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      limit
    });
  } catch (error) {
    console.error('GET /api/applications error', error);
    res.status(500).json({ message: 'Ошибка при получении заявок' });
  }
});

// POST /api/applications
router.post('/', async (req, res) => {
  try {
    const { fullName, phoneNumber, problemDescription } = req.body || {};

    if (!fullName || !phoneNumber) {
      return res.status(400).json({ message: 'ФИО и номер телефона обязательны' });
    }

    // Нормализация номера: оставляем цифры и ведущий плюс
    const normalizedPhone = (phoneNumber || '')
      .trim()
      .replace(/[^\d+]/g, '')
      // если есть плюсы внутри строки, оставляем только ведущий
      .replace(/(?!^\+)\+/g, '');

    // Простая валидация длины (лучше использовать libphonenumber-js)
    const digits = normalizedPhone.replace(/[^\d]/g, '');
    if (digits.length < 7 || digits.length > 15) {
      return res.status(400).json({ message: 'Неверный формат номера телефона' });
    }

    const application = new Application({
      fullName: fullName.trim(),
      phoneNumber: normalizedPhone,
      problemDescription: (problemDescription || '').trim()
    });

    await application.save();

    res.status(201).json({
      message: 'Заявка успешно отправлена',
      application
    });
  } catch (error) {
    console.error('POST /api/applications error', error);
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(e => e.message);
      return res.status(400).json({ message: messages.join(', ') });
    }
    res.status(500).json({ message: 'Ошибка при сохранении заявки' });
  }
});

export default router;

