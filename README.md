# Vitality 💊
### Affordable Healthcare. Smarter Medicine Access.

Vitality is an AI-powered healthcare accessibility platform designed to make medicines more affordable and accessible. It bridges the gap between patients, pharmacies, and healthcare providers through intelligent prescription analysis, medicine price comparisons, generic alternatives, and location-based pharmacy discovery.

The platform leverages AI to simplify prescription processing and helps users make more informed decisions about medicine affordability.

---

## 🚀 Key Features

### 🤖 AI-Powered Prescription Analysis
- Upload prescription images for automated medicine extraction.
- Leverages Groq-hosted LLMs and vision models to identify medicine names, dosage, frequency, and duration.
- Implements a multi-model fallback mechanism for improved service reliability.
- Matches extracted medicines against the platform's medicine database.
- Maintains prescription history for authenticated users.

### 💊 Intelligent Medicine Alternatives
- Discover affordable generic alternatives to prescribed medicines.
- Compare branded and generic medicine options.
- View medicine pricing and available alternatives.
- Access AI-assisted medicine information.

### 📍 Nearby Pharmacy Discovery
- Discover pharmacies based on geographical proximity.
- Visualize pharmacy locations using interactive Leaflet maps.
- View pharmacy-specific medicine availability and pricing.
- Display routes to nearby pharmacies.

### 👥 Multi-Role Authentication & Authorization
Three distinct user roles with dedicated functionality:

| Role | Capabilities |
|---|---|
| User | Search medicines, analyze prescriptions, manage cart and orders |
| Vendor | Manage inventory, monitor orders, access demand and pricing insights |
| Admin | Manage users, verify vendors and maintain medicine catalog |

### 📦 Vendor Management Dashboard
- Medicine inventory management.
- Bulk inventory uploads.
- Low-stock monitoring.
- Order management.
- Demand analytics and price insights.

### 💳 Payment Integration
- Razorpay payment gateway integration.
- Payment order creation and verification.

---

## 🛠️ Tech Stack

**Frontend**
- React.js
- Vite
- Tailwind CSS
- React Router
- Axios
- Framer Motion
- Leaflet / React Leaflet

**Backend**
- Node.js
- Express.js
- MongoDB
- Mongoose
- JWT Authentication
- bcryptjs

**AI & Intelligence**
- Groq API
- LLaMA Vision Models
- LLM-based prescription extraction
- Multi-model fallback architecture

**Other Integrations**
- Razorpay
- Leaflet Maps
- Python / FastAPI (supporting scraper service)

---

## 🏗️ Project Architecture

```text
Vitality/
│
├── frontend/
│   ├── public/
│   └── src/
│       ├── Components/
│       ├── Context/
│       ├── Layouts/
│       ├── Pages/
│       │   ├── Admin/
│       │   └── Auth/
│       ├── services/
│       └── vendor/
│
├── server/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── utils/
│   └── index.js
│
├── scrapper/
│   ├── main.py
│   └── requirements.txt
│
└── example.csv
```

---

## ⚙️ Getting Started

### Prerequisites

Make sure you have installed:

- Node.js
- npm
- MongoDB
- Python 3.x
- Git

### 1. Clone the Repository

```bash
git clone <YOUR_REPOSITORY_URL>
cd Vitality
```

### 2. Backend Setup

```bash
cd server
npm install
```

Create a `.env` file inside the `server` directory:

```env
PORT=5000
NODE_ENV=development

MONGO_URI=your_mongodb_connection_string

CLIENT_URL=http://localhost:5173

JWT_SECRET=your_jwt_secret
JWT_EXPIRES_IN=7d

GROQ_API_KEY=your_groq_api_key

ENCRYPTION_SECRET=your_encryption_secret
ADMIN_SECRET=your_admin_secret

RAZORPAY_KEY_ID=your_razorpay_key_id
RAZORPAY_KEY_SECRET=your_razorpay_key_secret

SCRAPPER_URL=your_scrapper_service_url
```

Start the backend:

```bash
npm start
```

Use the development script only if you configure one in the backend package.json.

Backend runs on:

```text
http://localhost:5000
```

### 3. Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend runs on:

```text
http://localhost:5173
```

### 4. Scraper Service Setup

```bash
cd scrapper

pip install -r requirements.txt

uvicorn main:app --reload
```

---

## 🔐 Security & Authentication

Vitality implements several security mechanisms:

- JWT-based authentication.
- Role-based access control (RBAC).
- Password hashing using bcryptjs.
- Protected API routes and authorization middleware.
- Verified-vendor access restrictions.
- Encryption utilities for sensitive prescription information.
- Environment-based configuration for API credentials.

---

## 🔌 API Overview

| Endpoint | Description |
|---|---|
| `/api/auth` | Registration, login and profile management |
| `/api/medicines` | Medicine search, alternatives and pricing |
| `/api/prescriptions` | Prescription scanning and analysis |
| `/api/vendor` | Vendor inventory and analytics |
| `/api/admin` | Administrative operations |
| `/api/cart` | Shopping cart management |
| `/api/orders` | Vendor order management |
| `/api/payment` | Payment creation and verification |
| `/api/health` | Backend health check |

---

## 🎯 Vision

Healthcare accessibility should not be determined by the price of a medicine.

Vitality aims to leverage artificial intelligence, intelligent medicine discovery, and location-based services to create a more transparent and accessible healthcare ecosystem.

---

## ⚠️ Disclaimer

Vitality is a healthcare technology project intended to assist with medicine discovery and prescription information extraction.

AI-generated prescription information and medicine alternatives must be verified by a qualified healthcare professional. The platform does not replace professional medical advice or prescriptions.

---

**Built with ❤️ to make healthcare more accessible.******
