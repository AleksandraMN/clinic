import mongoose from 'mongoose';
import { parsePhoneNumberFromString } from 'libphonenumber-js';

const applicationSchema = new mongoose.Schema({
  fullName: {
    type: String,
    required: true,
    trim: true,
    minlength: 2,
    maxlength: 100
  },
  phoneNumber: {
    type: String,
    required: true,
    trim: true,
    // Сохраняем нормализованный формат в отдельном поле через middleware
  },
  phoneNormalized: {
    type: String,
    index: true // если нужно быстро искать по номеру
  },
  problemDescription: {
    type: String,
    trim: true,
    maxlength: 2000
  }
}, {
  timestamps: true,
  toJSON: {
    virtuals: true,
    transform(doc, ret) {
      ret.id = ret._id;
      delete ret._id;
      delete ret.__v;
      return ret;
    }
  }
});

// Нормализация телефона перед сохранением
applicationSchema.pre('save', function(next) {
  if (this.isModified('phoneNumber')) {
    const parsed = parsePhoneNumberFromString(this.phoneNumber);
    if (parsed && parsed.isValid()) {
      this.phoneNormalized = parsed.number; // E.164 формат, например +79261234567
    } else {
      // Можно создавать ValidationError, если номер обязателен в корректном формате
      const err = new mongoose.Error.ValidationError(this);
      err.addError('phoneNumber', new mongoose.Error.ValidatorError({
        message: 'Неверный формат номера телефона'
      }));
      return next(err);
    }
  }
  next();
});

export default mongoose.model('Application', applicationSchema);
