
import React, { useState } from 'react';

const Form = () => {
  const [formData, setFormData] = useState({
    fullName: '',
    phoneNumber: '',
    problemDescription: ''
  });
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState(null);

  const validateForm = () => {
    const newErrors = {};
    
    if (!formData.fullName.trim()) {
      newErrors.fullName = 'ФИО обязательно';
    }
    
    if (!formData.phoneNumber.trim()) {
      newErrors.phoneNumber = 'Номер телефона обязателен';
    } else {
      const phone = (formData.phoneNumber || '').trim();

      // Разрешённые символы: опциональный + в начале, затем цифры, пробелы, дефисы и скобки
      const allowedPattern = /^[+]?[\d\s()-]+$/;

      if (!allowedPattern.test(phone)) {
        newErrors.phoneNumber = 'Неверный формат номера телефона';
      } else {
        const digitCount = phone.replace(/\D/g, '').length; // считаем только цифры
        if (digitCount < 10 || digitCount > 15) {
          newErrors.phoneNumber = 'Неверное количество цифр в номере телефона';
        }
      }
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    
    // Clear error when user types
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: null }));
    }
  };

  const formatPhoneNumber = (value) => {
    // Remove all non-digit characters
    const digits = value.replace(/\D/g, '');
    
    // Format as +X (XXX) XXX-XX-XX
    if (digits.length === 0) return '';
    if (digits.length <= 1) return `+${digits}`;
    if (digits.length <= 4) return `+${digits.slice(0, 1)} (${digits.slice(1)})`;
    if (digits.length <= 7) return `+${digits.slice(0, 1)} (${digits.slice(1, 4)}) ${digits.slice(4)}`;
    if (digits.length <= 9) return `+${digits.slice(0, 1)} (${digits.slice(1, 4)}) ${digits.slice(4, 7)}-${digits.slice(7)}`;
    return `+${digits.slice(0, 1)} (${digits.slice(1, 4)}) ${digits.slice(4, 7)}-${digits.slice(7, 9)}-${digits.slice(9, 11)}`;
  };

  const handlePhoneChange = (e) => {
    const formattedValue = formatPhoneNumber(e.target.value);
    setFormData(prev => ({ ...prev, phoneNumber: formattedValue }));
    
    if (errors.phoneNumber) {
      setErrors(prev => ({ ...prev, phoneNumber: null }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) return;
    
    setIsSubmitting(true);
    setSubmitStatus(null);
    
    try {
      const response = await fetch('/api/applications', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          fullName: formData.fullName.trim(),
          phoneNumber: formData.phoneNumber.replace(/\D/g, ''),
          problemDescription: formData.problemDescription.trim()
        })
      });
      
      const data = await response.json();
      
      if (response.ok) {
        setSubmitStatus({ type: 'success', message: data.message });
        setFormData({ fullName: '', phoneNumber: '', problemDescription: '' });
        setErrors({});
      } else {
        setSubmitStatus({ type: 'error', message: data.message || 'Ошибка при отправке формы' });
      }
    } catch (error) {
      setSubmitStatus({ type: 'error', message: 'Ошибка сети. Попробуйте позже.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="container">
      <div className="card">
        <div className="card-header">
          <h1 className="card-title">Запись к врачу</h1>
        </div>
        <div className="card-body">
          {submitStatus && (
            <div className={`alert alert-${submitStatus.type}`}>
              {submitStatus.message}
            </div>
          )}
          
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="fullName">ФИО *</label>
              <input
                type="text"
                id="fullName"
                name="fullName"
                value={formData.fullName}
                onChange={handleChange}
                className={`form-control ${errors.fullName ? 'error' : ''}`}
                placeholder="Введите ваше ФИО"
              />
              {errors.fullName && <div className="error-message" style={{color: '#ef4444', fontSize: '14px', marginTop: '4px'}}>{errors.fullName}</div>}
            </div>
            
            <div className="form-group">
              <label htmlFor="phoneNumber">Номер телефона *</label>
              <input
                type="tel"
                id="phoneNumber"
                name="phoneNumber"
                value={formData.phoneNumber}
                onChange={handlePhoneChange}
                className={`form-control ${errors.phoneNumber ? 'error' : ''}`}
                placeholder="+7 (999) 999-99-99"
              />
              {errors.phoneNumber && <div className="error-message" style={{color: '#ef4444', fontSize: '14px', marginTop: '4px'}}>{errors.phoneNumber}</div>}
            </div>
            
            <div className="form-group">
              <label htmlFor="problemDescription">Опишите вашу проблему</label>
              <textarea
                id="problemDescription"
                name="problemDescription"
                value={formData.problemDescription}
                onChange={handleChange}
                className="form-control textarea"
                placeholder="Расскажите о вашей проблеме (необязательно)"
              />
            </div>
            
            <button 
              type="submit" 
              className="btn"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Отправка...' : 'Отправить'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Form;
