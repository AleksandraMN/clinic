import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const SALT_ROUNDS = Number(process.env.BCRYPT_SALT_ROUNDS) || 12;

const userSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    // можно заменить на validator.isEmail в validate
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Неверный формат email']
  },
  password: {
    type: String,
    required: true,
    minlength: 6,
    select: false
  },
  role: {
    type: String,
    enum: ['operator', 'admin'],
    default: 'operator'
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true, transform(doc, ret) { delete ret.password; return ret; } },
  toObject: { virtuals: true, transform(doc, ret) { delete ret.password; return ret; } }
});

// Индекс на email (на случай если уникальный индекс не был создан автоматически)
userSchema.index({ email: 1 }, { unique: true });

// Hash password before saving
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, SALT_ROUNDS);
  next();
});

// Hash password when using findOneAndUpdate / findByIdAndUpdate и т.п.
userSchema.pre('findOneAndUpdate', async function(next) {
  const update = this.getUpdate();
  if (!update) return next();

  // поддерживаем варианты с $set
  const pwd = update.password || (update.$set && update.$set.password);
  if (!pwd) return next();

  const hashed = await bcrypt.hash(pwd, SALT_ROUNDS);

  if (update.password) update.password = hashed;
  if (update.$set && update.$set.password) update.$set.password = hashed;

  this.setUpdate(update);
  next();
});

// Method to compare passwords
userSchema.methods.comparePassword = async function(candidatePassword) {
  // Если пароль не выбран в запросе, нужно сначала получить пароль из БД
  return await bcrypt.compare(candidatePassword, this.password);
};

export default mongoose.model('User', userSchema);
