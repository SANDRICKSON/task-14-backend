require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const projectsRoutes = require('./routes/projectsRoutes');
const tasksRoutes = require('./routes/tasksRoutes');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');

const app = express();
const PORT = process.env.PORT || 3000;

// დაშვებული Frontend მისამართების სია (CORS კონფიგურაცია)
const defaultOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:5174',
  'http://127.0.0.1:5174',
  'http://localhost:4173',
  'http://127.0.0.1:4173',
  'http://localhost:3000'
];

const envOrigins = (process.env.CLIENT_URL || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const allowedOrigins = [...new Set([...defaultOrigins, ...envOrigins])];

const corsOptions = {
  origin(origin, callback) {
    // Curl, Postman ან server-to-server მოთხოვნებს origin არ აქვთ
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    const corsError = new Error(`CORS აკრძალვა: მისამართი ${origin} არ არის დაშვებული.`);
    corsError.status = 403;
    return callback(corsError);
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true
};

// CORS middleware (React Frontend-თან უსაფრთხო კავშირისთვის)
app.use(cors(corsOptions));

// Body parser middleware (JSON მოთხოვნების დასამუშავებლად)
app.use(express.json());

// Root endpoint - API-ის ინფორმაცია და ხელმისაწვდომი რესურსები
app.get('/', (req, res) => {
  res.status(200).json({
    message: 'Welcome to Sandro Katamadze MongoDB & Mongoose CRUD REST API',
    resources: {
      auth: {
        register: '/api/auth/register',
        login: '/api/auth/login',
        me: '/api/auth/me'
      },
      users: {
        base: '/api/users',
        alias: '/api/user',
        methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
        single: '/api/users/:id'
      },
      projects: {
        base: '/api/projects',
        methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
        single: '/api/projects/:id'
      },
      tasks: {
        base: '/api/tasks',
        methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
        single: '/api/tasks/:id'
      }
    }
  });
});

// Routes-ის ინტეგრაცია
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/user', userRoutes); // შენარჩუნებულია წინა დავალების მხოლობითი ფორმაც
app.use('/api/projects', projectsRoutes);
app.use('/api/tasks', tasksRoutes);

// 404 Not Found და General Error Handling Middleware
app.use(notFound);
app.use(errorHandler);

// მონაცემთა ბაზასთან დაკავშირება და სერვერის გაშვება
const startServer = async () => {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`სერვერი წარმატებით გაეშვა პორტზე http://localhost:${PORT}`);
  });
};

if (require.main === module) {
  startServer();
}

module.exports = app;
