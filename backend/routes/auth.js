import express from 'express';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';

const router = express.Router();

router.post('/login', async (req, res) => {
  try {
    const email = (req.body.email || '').trim().toLowerCase();
    const password = req.body.password;

    if (!email || !password) {
      return res.status(400).json({ message: 'Пожалуйста, укажите email и пароль' });
    }

    // Убедитесь, что секрет задан в окружении
    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) {
      console.error('JWT_SECRET is not set');
      return res.status(500).json({ message: 'Конфигурация сервера' });
    }

    // Если в схеме password хранится с select: false, нужно явно запросить поле
    // Пример: User.findOne({ email }).select('+password')
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      // Не разглашаем, существует ли аккаунт
      return res.status(401).json({ message: 'Неверные учетные данные' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      // Здесь можно инкрементировать счётчик неудачных попыток и при необходимости блокировать аккаунт
      return res.status(401).json({ message: 'Неверные учетные данные' });
    }

    // Формируем полезную нагрузку токена
    const payload = {
      userId: user._id.toString(),
      role: user.role
    };

    const token = jwt.sign(payload, jwtSecret, { expiresIn: '7d' });

    // Опционально: установить httpOnly cookie
    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000
    });

    // Возвращаем безопасную информацию о пользователе
    res.json({
      token,
      user: {
        id: user._id,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    console.error('POST /api/auth/login error', error);
    res.status(500).json({ message: 'Ошибка сервера' });
  }
});

export default router;




