// server.js - السيرفر الكامل

// 1. استيراد الحزم
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

// 2. إنشاء التطبيق
const app = express();
const PORT = process.env.PORT || 5000;

// 3. Middleware
app.use(cors()); // للسماح بالاتصال من المتصفح
app.use(express.json()); // لقراءة البيانات من JSON
app.use(express.urlencoded({ extended: true })); // لقراءة البيانات من النماذج
app.use(express.static('public')); // لعرض ملفات HTML, CSS, JS من مجلد public

// 4. الاتصال بقاعدة البيانات
mongoose.connect(process.env.MONGODB_URI, {
  serverSelectionTimeoutMS: 5000,
  socketTimeoutMS: 45000,
})
.then(() => {
  console.log('🟢 متصل بقاعدة البيانات بنجاح');
})
.catch(err => {
  console.error('🔴 خطأ في الاتصال:', err.message);
});

// 5. استيراد نموذج المستخدم
const User = require('./models/User');

// 6. مسار التسجيل
// Route: تسجيل مستخدم جديد
app.post('/api/register', async (req, res) => {
  try {
    const { name, email, password, artType } = req.body;

    // التحقق من وجود المستخدم
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'هذا البريد مسجل مسبقاً' });
    }

    // استيراد bcrypt وتشفير السر
    const bcrypt = require('bcrypt');
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // إنشاء مستخدم جديد بالسر المشفر
    const newUser = new User({
      name,
      email,
      password: hashedPassword,
      artType
    });

    await newUser.save();

    res.status(201).json({ 
      message: 'تم التسجيل بنجاح!', 
      user: { name, email, artType } 
    });
  } catch (error) {
    res.status(500).json({ 
      message: 'خطأ في الخادم', 
      error: error.message 
    });
  }
});

// 7. الصفحة الرئيسية (اختياري)
// Route: جلب جميع المستخدمين
app.get('/api/users', async (req, res) => {
  try {

    // جلب جميع المستخدمين من قاعدة البيانات (بدون كلمة المرور)
    const users = await User.find().select('name email artType createdAt');
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: 'خطأ في جلب البيانات', error: error.message });
  }
});

// Route: تسجيل الدخول
app.post('/api/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // التحقق من وجود المستخدم
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: 'البريد أو كلمة المرور غير صحيحة' });
    }

    // التحقق من كلمة المرور
    const bcrypt = require('bcrypt');
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'البريد أو كلمة المرور غير صحيحة' });
    }

    // توليد JWT
    const jwt = require('jsonwebtoken');
    const token = jwt.sign(
      { userId: user._id, email: user.email },
      'secret-key-for-fnnan', // 🔑 مفتاح سري (غيره لاحقاً)
      { expiresIn: '7d' }    // الصلاحية: 7 أيام
    );

    // إرسال الرد مع الـ Token
    res.json({
      message: 'تم تسجيل الدخول بنجاح',
      token: token,
      user: {
        name: user.name,
        email: user.email,
        artType: user.artType
      }
    });
  } catch (error) {
    res.status(500).json({
      message: 'خطأ في الخادم',
      error: error.message
    });
  }
});

// 8. تشغيل الخادم
app.listen(PORT, () => {
  console.log(`🚀 الخادم يعمل على http://localhost:${PORT}`);
});