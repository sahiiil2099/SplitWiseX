# SplitWiseX

A full-stack personal finance and expense-sharing platform built using the PERN stack.

SplitWiseX helps users manage their personal finances, track income and expenses, share expenses with friends, and simplify group settlements.

## Live Demo

**Live Application:** https://split-wise-x-puce.vercel.app

**Backend API:** https://splitwisex-0ioi.onrender.com

## Features

- User registration and authentication
- Personal income and expense tracking
- Transaction categorization
- Monthly financial analytics
- Create and manage expense-sharing groups
- Equal and custom expense splitting
- Individual balance tracking
- Simplified settlement suggestions
- Responsive dashboard

## Tech Stack

### Frontend
- React
- Vite
- Tailwind CSS
- React Router
- Recharts
- Lucide React

### Backend
- Node.js
- Express.js
- PostgreSQL
- Prisma ORM
- JWT Authentication
- bcrypt

## Project Structure

```text
SplitWiseX/
├── frontend/
│   ├── src/
│   ├── public/
│   └── package.json
│
├── backend/
│   ├── prisma/
│   ├── src/
│   ├── tests/
│   └── package.json
│
├── .gitignore
└── README.md
```

## Getting Started

### Prerequisites

- Node.js
- npm
- PostgreSQL

### 1. Clone the repository

```bash
git clone https://github.com/sahiiil2099/SplitWiseX.git
cd SplitWiseX
```

### 2. Backend setup

```bash
cd backend
npm install
```

Create a `.env` file using `.env.example` and configure:

```env
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/splitwisex?schema=public"
JWT_SECRET="your_secret_key"
PORT=5000
```

Run database migrations:

```bash
npx prisma migrate dev
```

Start the backend:

```bash
npm run dev
```

### 3. Frontend setup

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

## Testing

Run backend tests:

```bash
cd backend
npm test
```

## Future Improvements

- Add recurring transactions.
- Add email notifications and reminders.
- Add export functionality for financial reports.
- Improve mobile responsiveness.
- Add automated end-to-end testing.

## Author

Sahil Panchal

## License

This project is currently developed for educational and portfolio purposes.
